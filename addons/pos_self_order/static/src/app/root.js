import { whenReady } from "@odoo/owl";
import { selfOrderIndex as Index } from "./entry";
import { mountComponent } from "@web/env";

whenReady(() => mountComponent(Index, document.body));
