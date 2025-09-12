from odoo import api, fields, models
from odoo.addons.hr.models.hr_version import format_date_abbr


class HrVersion(models.Model):
    _inherit = "hr.version"

    date_version = fields.Date(groups="hr.group_hr_user,hr_recruitment.group_hr_recruitment_user")
    hr_responsible_id = fields.Many2one(groups="hr.group_hr_user,hr_recruitment.group_hr_recruitment_user")
    contract_template_payroll_summary = fields.Html(
        string="Contract Summary",
        compute="_compute_contract_template_payroll_summary",
        compute_sudo=True,
        sanitize=False,
    )

    @api.depends(
        "work_location_id",
        "contract_type_id",
        "structure_type_id",
        "wage",
        "contract_wage",
        "currency_id",
        "contract_date_start",
        "contract_date_end",
        "trial_date_end",
    )
    def _compute_contract_template_payroll_summary(self):
        for record in self:
            if record.employee_id or self.env.user.has_group("hr.group_hr_user"):
                record.contract_template_payroll_summary = False
                continue

            left_col = []
            right_col = []

            if record.work_location_id:
                left_col.append(f"<tr><th>Work Location</th><td>{record.work_location_id.display_name}</td></tr>")
            if record.contract_type_id:
                left_col.append(f"<tr><th>Contract Type</th><td>{record.contract_type_id.display_name}</td></tr>")
            if record.structure_type_id:
                left_col.append(f"<tr><th>Salary Structure</th><td>{record.structure_type_id.display_name}</td></tr>")
            if record.contract_date_start:
                left_col.append(f"<tr><th>Start Date</th><td>{record.contract_date_start}</td></tr>")
            if record.contract_date_end:
                left_col.append(f"<tr><th>End Date</th><td>{record.contract_date_end}</td></tr>")
            if record.trial_date_end:
                left_col.append(f"<tr><th>Trial Period End</th><td>{record.trial_date_end}</td></tr>")

            if record.wage:
                right_col.append(f"<tr><th>Wage</th><td>{record.wage} {record.currency_id.symbol}</td></tr>")
            if record.wage:
                yearly = record.wage * 12
                right_col.append(f"<tr><th>Yearly Cost</th><td>{yearly:.2f} {record.currency_id.symbol}</td></tr>")

            if left_col or right_col:
                record.contract_template_payroll_summary = f"""
                    <div>
                        <h4 style="margin:40px 0 10px;">
                            Contract Summary
                        </h4>
                        <div style="display:flex;gap:28px;">
                            <table style="flex:1;border-collapse:collapse;">{''.join(left_col)}</table>
                            <table style="flex:1;border-collapse:collapse;">{''.join(right_col)}</table>
                        </div>
                    </div>
                """
            else:
                record.contract_template_payroll_summary = "<p><i>No summary available</i></p>"
