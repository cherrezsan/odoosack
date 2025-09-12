import { Component } from "@odoo/owl";
import { registry } from "@web/core/registry";
import { CustomColorPicker } from "../custom_color_picker/custom_color_picker";

class ColorPickerCustomTab extends Component {
    static template = "web.ColorPickerCustomTab";
    static components = { CustomColorPicker };
    static props = {
        applyColor: Function,
        colorPickerNavigation: Function,
        onClick: Function,
        onColorPreview: Function,
        onMouseOver: Function,
        onMouseOut: Function,
        onFocusinOut: Function,
        onFocusout: Function,
        onHoverOut: Function,
        getUsedCustomColors: Function,
        currentCustomColor: String,
        defaultColorSet: String,
        defaultOpacity: Number,
        grayscales: Object,
        themeColorPrefix: String,
        showRgbaField: Boolean,
        noTransparency: Boolean,
        currentColorPreview: String,
        setOnCloseCallback: Function,
        setOperationCallbacks: Function,
    };
    setup() {
        this.usedCustomColors = this.props.getUsedCustomColors();
    }
}

registry.category("color_picker_tabs").add("Custom", ColorPickerCustomTab);
