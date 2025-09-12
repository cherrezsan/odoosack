import { patch } from "@web/core/utils/patch";
import { DatetimePlaceholderField } from "@sale/js/datetime_placeholder_field/datetime_placeholder_field";
import { formatDateTime } from "@web/views/fields/formatters";


patch(DatetimePlaceholderField.prototype, {
    get placeholder() {
        const { delivery_status, effective_date } = this.props.record.data;
        return delivery_status === "full" && effective_date
            ? formatDateTime(effective_date, { numeric: false, showTime: true, showSeconds: this.props.showSeconds ?? false })
            : super.placeholder;
    }
});
