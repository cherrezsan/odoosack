import { Component } from "@odoo/owl";
import { registry } from "@web/core/registry";

class ColorPickerSolidTab extends Component {
    static template = "web.ColorPickerSolidTab";
    static props = {
        colorPickerNavigation: Function,
        onClick: Function,
        onMouseOver: Function,
        onMouseOut: Function,
        onFocusinOut: Function,
        onFocusout: Function,
        currentCustomColor: String,
        defaultColorSet: String,
        defaultColors: Array,
        defaultThemeColorVars: Array,
        themeColorPrefix: String,
    };
}

registry.category("color_picker_tabs").add("Solid", ColorPickerSolidTab);
