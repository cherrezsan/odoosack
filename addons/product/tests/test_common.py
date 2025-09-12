# -*- coding: utf-8 -*-
# Part of Odoo. See LICENSE file for full copyright and licensing details.

from odoo.tests import tagged

from odoo.addons.product.tests.common import ProductCommon


@tagged('post_install', '-at_install')
class TestProduct(ProductCommon):

    def setUp(self):
        super().setUp()
        self.Tax = self.env['account.tax']
        self.Product = self.env['product.template']

        self.tax_active = self.Tax.create({
            'name': 'Active Tax',
            'amount': 10,
            'type_tax_use': 'sale',
            'active': True,
        })
        self.tax_inactive = self.Tax.create({
            'name': 'Inactive Tax',
            'amount': 20,
            'type_tax_use': 'sale',
            'active': False,
        })

        self.prod_with_active = self.Product.create({
            'name': 'Product Active Tax',
            'list_price': 100,
            'taxes_id': [(6, 0, [self.tax_active.id])],
        })
        self.prod_with_inactive = self.Product.create({
            'name': 'Product Inactive Tax',
            'list_price': 200,
            'taxes_id': [(6, 0, [self.tax_inactive.id])],
        })

    def test_groupby_taxes_id_filters_inactive(self):
        """Inactive taxes should not appear in read_group results"""
        res = self.Product.read_group(
            domain=[],
            fields=['list_price', 'taxes_id'],
            groupby=['taxes_id'],
        )

        tax_ids = {r['taxes_id'][0] for r in res if r['taxes_id']}
        self.assertIn(self.tax_active.id, tax_ids, "Active tax should appear in group by")
        self.assertNotIn(self.tax_inactive.id, tax_ids, "Inactive tax should not appear in group by")

    def test_common(self):
        self.assertEqual(self.consumable_product.type, 'consu')
        self.assertEqual(self.service_product.type, 'service')

        account_module = self.env['ir.module.module']._get('account')
        if account_module.state == 'installed':
            self.assertFalse(self.consumable_product.taxes_id)
            self.assertFalse(self.service_product.taxes_id)

        self.assertFalse(self.pricelist.item_ids)
        self.assertEqual(
            self.env['product.pricelist'].search([]),
            self.pricelist,
        )
        self.assertEqual(
            self.env['res.partner'].search([]).property_product_pricelist,
            self.pricelist,
        )
        self.assertEqual(self.pricelist.currency_id.name, 'USD')
        self.assertEqual(self.pricelist.discount_policy, 'with_discount')
