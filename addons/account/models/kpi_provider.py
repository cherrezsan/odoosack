from odoo import api, models


class KpiProvider(models.AbstractModel):
    _inherit = 'kpi.provider'

    @api.model
    def get_account_kpi_summary(self):
<<<<<<< f37331763d80ef22642d1faac73dec1e5e592c6b
        AccountMove = self.env['account.move']
        grouped_draft_moves = AccountMove._read_group([('state', '=', 'draft')], ['move_type'], ['move_type:count'])
||||||| 5044b37fe05b7f031bc935912a4c695143e67c7a
        AccountMove = self.env['account.move']
        grouped_draft_moves = AccountMove._read_group([('state', '=', 'draft')], ['move_type'], ['move_type'])
=======
        grouped_moves_to_report = self.env['account.move']._read_group([
            '|', ('state', '=', 'draft'),
            '&', ('state', '=', 'posted'), ('to_check', '=', True),
        ], ['journal_id'], ['journal_id'])
>>>>>>> a69762154fcc9fd253cf9daedbdb37a9c9720b7c

        FieldsSelection = self.env['ir.model.fields.selection'].with_context(lang=self.env.user.lang)
        journal_type_names = {x.value: x.name for x in FieldsSelection.search([
            ('field_id.model', '=', 'account.journal'),
            ('field_id.name', '=', 'type'),
        ])}

        journals = self.env['account.journal'].browse(x['journal_id'][0] for x in grouped_moves_to_report)
        journal_type_by_journal_id = dict(journals.mapped(lambda j: (j.id, j.type)))
        count_by_type = {}
        for group in grouped_moves_to_report:
            journal_id = group['journal_id'][0]
            journal_type = journal_type_by_journal_id[journal_id]
            count_by_type[journal_type] = count_by_type.get(journal_type, 0) + group['journal_id_count']

        return [{
<<<<<<< f37331763d80ef22642d1faac73dec1e5e592c6b
            'id': f'account_move_type.{move_type}',
            'name': move_type_names[move_type],
||||||| 5044b37fe05b7f031bc935912a4c695143e67c7a
            'id': f'account_move_type.{group["move_type"]}',
            'name': move_type_names[group['move_type']],
=======
            'id': f'account_journal_type.{journal_type}',
            'name': journal_type_names[journal_type],
>>>>>>> a69762154fcc9fd253cf9daedbdb37a9c9720b7c
            'type': 'integer',
<<<<<<< f37331763d80ef22642d1faac73dec1e5e592c6b
            'value': count,
        } for move_type, count in grouped_draft_moves]
||||||| 5044b37fe05b7f031bc935912a4c695143e67c7a
            'value': group['move_type_count'],
        } for group in grouped_draft_moves]
=======
            'value': count,
        } for journal_type, count in count_by_type.items()]
>>>>>>> a69762154fcc9fd253cf9daedbdb37a9c9720b7c

    @api.model
    def get_kpi_summary(self):
        result = super().get_kpi_summary()
        result.extend(self.get_account_kpi_summary())
        return result
