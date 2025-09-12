from odoo import fields, models


class ProjectTemplateCreateWizard(models.TransientModel):
    _inherit = 'project.template.create.wizard'

    lead_id = fields.Many2one('crm.lead', export_string_translation=False)

    def _get_template_whitelist_fields(self):
        res = super()._get_template_whitelist_fields()
        if self.lead_id:
            res.append("lead_id")
        return res

    def action_create_project_from_lead(self):
        """Create a project either from template or directly if no template is set."""
        self.ensure_one()
        if self.template_id:
            project = self._create_project_from_template()
        else:
            values = {
                'partner_id': self.lead_id.partner_id.id,
                'company_id': self.lead_id.company_id.id,
            }
            project = self.env['project.project'].create(values)
        if project.lead_id:
            project.lead_id.message_post(body=self.env._('%s Project created', project._get_html_link()))
        return project.action_view_tasks()
