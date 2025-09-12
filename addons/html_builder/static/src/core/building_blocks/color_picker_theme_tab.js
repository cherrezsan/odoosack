import { Component } from "@odoo/owl";
import { registry } from "@web/core/registry";

class ColorPickerThemeTab extends Component {
    static template = "html_builder.ColorPickerThemeTab";
    static props = {
        onClick: Function,
        onMouseOver: Function,
        onMouseOut: Function,
        onMouseLeave: Function,
        onFocusinOut: Function,
        onFocusout: Function,
        selectedColorCombination: String,
    };
}

registry.category("color_picker_tabs").add("Theme", ColorPickerThemeTab, { sequence: 10 });
