import json
import base64
from io import BytesIO

from odoo import http
from odoo.http import request
from odoo.exceptions import MissingError


class PosQrController(http.Controller):

    @http.route('/pos/qr_stands/<int:config_id>', type='http', auth='user')
    def qr_stands_redirect(self, config_id, **kwargs):
        pos_config = request.env['pos.config'].browse(config_id)
        if not request.env.user._is_internal():
            return request.not_found()

        config_qr_data = pos_config.get_pos_qr_order_data()
        if config_qr_data and config_qr_data.get("success") and config_qr_data.get("redirect_url"):
            table_data = config_qr_data.get("table_data", [])
            unsanitizable_image = []
            sanitized_table_data = []
            # sanitize table data to ensure JSON serializability
            buffered = BytesIO()
            for data in table_data:
                if isinstance(data.get("image"), object):
                    try:
                        data["image"].save(buffered, format="PNG")
                        data["image"] = base64.b64encode(buffered.getvalue()).decode()
                    except Exception:  # noqa: BLE001
                        unsanitizable_image.append(data.get("name", "unknown"))
                sanitized_table_data.append(data)
            if unsanitizable_image:
                raise MissingError(f"Could not serialize images for tables: {', '.join(unsanitizable_image)}")

            html_form = f"""
                <html>
                    <body onload="document.forms[0].submit()">
                        <form action="{config_qr_data.get("redirect_url")}" method="post">
                        <input type="hidden" name="db_name" value="{config_qr_data.get('db_name')}"/>
                        <input type="hidden" name="table_data" value='{json.dumps(sanitized_table_data)}'/>
                        <input type="hidden" name="self_ordering_mode" value="{config_qr_data.get('self_ordering_mode')}"/>
                        <input type="hidden" name="zip_archive" value="{config_qr_data.get('zip_archive')}"/>
                        </form>
                    </body>
                </html>
            """
            return request.make_response(html_form, headers=[('Content-Type', 'text/html')])
