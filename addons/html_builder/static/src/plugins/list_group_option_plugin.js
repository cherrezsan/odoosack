import { BuilderAction } from "@html_builder/core/builder_action";
import { Plugin } from "@html_editor/plugin";
import { registry } from "@web/core/registry";

class ListGroupOptionPlugin extends Plugin {
    static id = "listGroupOptionPlugin";
    static dependencies = [
        "selection",
    ]
    selector = ".s_list_group";
    resources = {
        builder_options: {
            template: "html_builder.ListGroupOption",
            selector: ".s_list_group",
        },
        so_content_addition_selector: [".s_list_group"],
        builder_actions: {
            SetListIconAction,
        },
        after_split_element_handlers: this.afterSplitElement.bind(this),
        delete_backward_overrides: this.deleteBackward.bind(this),
    };

    deleteBackward({ endContainer }) {

    }

    afterSplitElement({secondPart}) {
        const listGroup = secondPart.closest?.(".s_list_group");
        if (listGroup && secondPart.tagName === "LI") {
            const icon = listGroup.dataset.icon || "fa-check";

            const spanEl = document.createElement("span");
            spanEl.className = "me-2 d-inline-flex align-items-center justify-content-center rounded-circle bg-light p-2";
            spanEl.setAttribute("contenteditable", "false");

            const iconEl = document.createElement("i");
            iconEl.className = `fa ${icon} list-icon text-primary`;
            iconEl.setAttribute("contenteditable", "false");
            spanEl.appendChild(iconEl);

            const pEl = secondPart.firstChild;
            pEl.prepend(spanEl);

            const myNode = this.document.createTextNode("\u200B")
            pEl.appendChild(myNode);

            setTimeout(()=> {
                this.dependencies.selection.setSelection({anchorNode: spanEl.nextSibling, anchorOffset: spanEl.nextSibling.length});
            }, 0)
        }
    }
}

export class SetListIconAction extends BuilderAction {
    static id = "setListIcon";

    apply({ editingElement, params: { mainParam: icon } }) {
        editingElement.dataset.icon = icon;

        const iconEls = editingElement.querySelectorAll(".list-icon");
        iconEls.forEach((iconEl) => {
            iconEl.className = ["fa", icon, "list-icon", "text-primary"].join(" ");
        });
    }

    isApplied({ editingElement, params: { mainParam: icon } }) {
        return editingElement.dataset.icon === icon;
    }
}

registry.category("website-plugins").add(ListGroupOptionPlugin.id, ListGroupOptionPlugin);
