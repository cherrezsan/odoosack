import { ProductCatalogKanbanController } from "@product/product_catalog/kanban_controller";
import { onWillStart, useState, useSubEnv, useEffect, onRendered } from "@odoo/owl";
import { useDebounced } from "@web/core/utils/timing";
import { useBus } from "@web/core/utils/hooks";
const { DateTime } = luxon;

function toServerDatetime(s) {
    return new Date(s).toISOString().slice(0, 19).replace("T", " ");
}

/* Controller reacts to most UI events on product catalog view (eg. next page, filters, suggestion changes),
 * pass suggestion inputs to backend through context, and reorders kanban records based on backend computations.
 * Eg. Toggle suggest OFF -> loose suggest ctx -> product.suggested_qty set to 0 -> re-render normal catalog
 * Context passed to product.product AND purchase.order (see ./kaban_model.js) because record card is based on
 * both product.product (eg. monthly demand, forecast) and purchase.order (card highlighted, Add button) */
export class PurchaseSuggestCatalogKanbanController extends ProductCatalogKanbanController {
    setup() {
        super.setup();
        this.state = useState({
            numberOfDays: this.props.context.vendor_suggest_days,
            basedOn: this.props.context.vendor_suggest_based_on,
            percentFactor: this.props.context.vendor_suggest_percent,
            poState: this.props.context.po_state,
            totalEstimatedPrice: 0.0,
            currencyId: this.props.context.product_catalog_currency_id,
            digits: this.props.context.product_catalog_digits,
            vendorName: this.props.context.vendor_name,
            suggestToggle: this._loadSuggestToggleState(),
            inOrderFilterOn: false,
        });

        onWillStart(async () => {
            this._baseContext = { ...this.model.config.context }; // For resetting when suggest is off
        });

        // On every UI change reorder grid if it is not ordered
        onRendered(async () => {
            if (this.state.suggestToggle.isOn) {
                await this._reorderKanbanGrid(); // idempotent reorder
            }
        });

        // Computes and reloads suggestion using what the user sees (searchModel domain)
        // ie. all products suggested qty computed but only the ones in search domain displayed
        this._kanbanReload = async () => {
            this.env.model.config.domain = this.env.searchModel.domain;
            this.env.model.config.context = this._getCatalogContext();
            if (this.state.suggestToggle.isOn) {
                await this._computeTotalEstimatedPrice();
            }
            await this.env.model.root.load(); // Reload the Kanban with ctx
        };

        // Reload using a 300ms delay to avoid rendering entire kanban on each digit change
        this._debouncedKanbanReload = useDebounced(async () => {
            this._kanbanReload();
        }, 300); // Enough to type eg. 110 in percent input without rendering 3 times

        useEffect(
            () => {
                this._debouncedKanbanReload();
            },
            () => [this.state.basedOn, this.state.numberOfDays, this.state.percentFactor]
        );

        useEffect(
            () => {
                const toggleFilter = this.state.suggestToggle.isOn;
                this._toggleFilter("suggested_or_ordered", toggleFilter);
                // if (!changed) {
                this._kanbanReload(); // Reloads if toggled suggest off with filter deactivated.
                // }
            },
            () => [this.state.suggestToggle.isOn]
        );

        // Recompute Kanban on filter changes (incl. sidebar category filters)
        // IMPROVE: 2x network call as the searchModel also triggers a reload
        // --> either cancel search reload or try to make it activate suggest
        // logic (like I did with reordering onRendered but harder for compute)
        useBus(this.env.searchModel, "update", () => {
            this.env.searchModel.globalContext = this._getCatalogContext(); // so compute has the correct context
            if (this.state.suggestToggle.isOn) {
                this.model.config.domain = this.env.searchModel.domain;
                this._computeTotalEstimatedPrice();
                this.state.inOrderFilterOn = this.env.searchModel.searchDomain.some(
                    (leaf) => leaf[0] === "is_in_purchase_order" && leaf[2] === true
                ); // Flag for outOfSync issues in Kanban Record
            }
            this._kanbanReload();
        });

        const onAddAll = async () => {
            await this.model.orm.call("purchase.order", "action_purchase_order_suggest", [
                this._getCatalogContext()["order_id"],
                this.env.searchModel.domain,
                this._getCatalogContext(),
            ]);
            const changed = this._toggleFilter("suggested_or_ordered", true);
            if (!changed) {
                this._kanbanReload(); // Reloads if "Add All" with filter already activated.
            }
        };

        useSubEnv({
            suggest: this.state,
            addAllProducts: onAddAll,
            _kanbanReload: this._kanbanReload,
        });
    }

    /** On pagination change (eg. left and right arrow) */
    async onUpdatedPager() {
        this._kanbanReload();
    }

    async _computeTotalEstimatedPrice() {
        const product_prices = await this.orm.searchRead(
            "product.product",
            this.env.searchModel.domain,
            ["suggest_estimated_price"],
            { context: this._getCatalogContext() }
        );
        this.state.totalEstimatedPrice = product_prices.reduce(
            (sum, p) => sum + Number(p.suggest_estimated_price || 0),
            0
        );
    }

    /**
     * Moves records with suggested_qty > 0 to the front, keeping original order if
     * the records are not already in order. Works with normal and group filters but
     * not accross pagination (eg if 41st record has suggested qty > 0 it won't show).
     * @returns {null} Forces a render by not sorting in place if not already in order.
     */
    async _reorderKanbanGrid() {
        const sortBySuggested = (list) => {
            const suggestProducts = list.filter((record) => record.data.suggested_qty > 0);
            const notSuggestedProducts = list.filter((record) => record.data.suggested_qty == 0);
            return [...suggestProducts, ...notSuggestedProducts];
        };

        const isGroupFilterOff = this.model.config.groupBy.length === 0;
        if (isGroupFilterOff) {
            if (!this._isKanbanOrdered(this.model.root.records)) {
                this.model.root.records = sortBySuggested(this.model.root.records);
            }
        } else {
            for (const group of this.model.root.groups || []) {
                if (!this._isKanbanOrdered(group.list.records)) {
                    group.list.records = sortBySuggested(group.list.records);
                }
            }
        }
    }

    // Returns true if all suggested products are before not suggested
    _isKanbanOrdered(records) {
        let lastSuggested = false;
        for (const record of records) {
            const isProductSuggested = (record.data.suggested_qty || 0) > 0;
            if (!isProductSuggested) {
                lastSuggested = true;
            } else if (lastSuggested) {
                return false; // If we see again suggested after 1st non suggested
            }
        }
        return true;
    }

    /** Toggles searchModel filters based on filter name and desired state
     * @param {string} filterName eg. "suggested_or_ordered"
     * @param {boolean} turnOn eg. toggles filter "On" if turnOn = true and filter is currently "Off"
     * @return {boolean} returns true if we toggled a filter and false if we didn't
     */
    _toggleFilter(filterName, turnOn) {
        const sm = this.env.searchModel;
        const inTheOrderFilter = Object.values(sm.searchItems).find(
            (searchItem) => searchItem.name === filterName
        );
        const isFilterOn = sm.query.some((f) => f.searchItemId === inTheOrderFilter.id);
        if ((turnOn && !isFilterOn) || (!turnOn && isFilterOn)) {
            sm.toggleSearchItem(inTheOrderFilter.id);
            return true;
        }
        return false;
    }

    /**
     * Packs the suggest parameters in a object to pass to backend (product & purchase_order models)
     * @returns {Object} base context if suggest is OFF or base + suggest context
     */
    _getCatalogContext() {
        if (this.state.suggestToggle.isOn === false) {
            return this._baseContext; // removes suggest context
        }
        const [start, limit] = this._getMonthlyDemandRange(this.state.basedOn);
        return {
            ...this._baseContext,
            domain: this.model.config.domain,
            warehouse_id: this.props.context.warehouse_id,
            monthly_demand_start: toServerDatetime(start),
            monthly_demand_limit: toServerDatetime(limit),
            suggest_based_on: this.state.basedOn,
            suggest_days: this.state.numberOfDays,
            suggest_percent: this.state.percentFactor,
        };
    }

    /** Loads last suggest toggle state from local storage (defaults to true) */
    _loadSuggestToggleState() {
        if (this.props.context.po_state !== "draft") {
            return { isOn: false };
        }
        const local_state = JSON.parse(localStorage.getItem("purchase_stock.suggest_toggle_state"));
        if (local_state?.isOn !== undefined) {
            return local_state;
        }
        return { isOn: true };
    }

    /** Transform a string to its equivalent date range using hardcoded rules */
    _getMonthlyDemandRange(basedOn) {
        const now = DateTime.now();
        let startDate = now;
        let limitDate = now;

        if (!basedOn || basedOn === "actual_demand" || basedOn === "30_days") {
            startDate = now.minus({ days: 30 });
        } else if (basedOn === "one_week") {
            startDate = now.minus({ weeks: 1 });
        } else if (basedOn === "three_months") {
            startDate = now.minus({ months: 3 });
        } else if (basedOn === "one_year") {
            startDate = now.minus({ years: 1 });
        } else {
            startDate = DateTime.local(now.year - 1, now.month, now.day);

            if (basedOn === "last_year_m_plus_1") {
                startDate = startDate.plus({ months: 1 });
            } else if (basedOn === "last_year_m_plus_2") {
                startDate = startDate.plus({ months: 2 });
            }

            if (basedOn === "last_year_quarter") {
                limitDate = startDate.plus({ months: 3 });
            } else {
                limitDate = startDate.plus({ months: 1 });
            }
        }

        return [startDate, limitDate];
    }
}
