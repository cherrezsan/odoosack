import { Component } from "@odoo/owl";

export class ReceiptHeader extends Component {
    static template = "point_of_sale.ReceiptHeader";
    static props = {
        order: Object,
        logoUrl: { type: String, optional: true },
    };
    static defaultProps = {
        basic_receipt: false,
    };

    get order() {
        return this.props.order;
    }

    get logoUrl() {
        return this.props.logoUrl || this.order.config.getReceiptLogoUrl();
    }

    get partnerAddress() {
        return this.order.partner_id.pos_contact_address
            .split("\n")
            .filter((line) => line.trim() !== "")
            .join(", ");
    }
}
