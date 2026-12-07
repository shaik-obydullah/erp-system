import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { fetchSaleDetails } from '../api/client';
import { useConfig } from '../context/ConfigContext';

export default function SaleDetailScreen({ route }) {
  const { saleId } = route.params;
  const { currencySign } = useConfig();
  const [sale, setSale] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data = await fetchSaleDetails(saleId);
        // API may return sale directly or wrapped
        const s = data?.sale || data?.data || data;
        const details = s?.details || s?.sale_details || data?.details || data?.sale_details || [];
        setSale(s);
        setItems(Array.isArray(details) ? details : []);
      } catch (e) {
        console.log('Sale detail error', e?.message);
      } finally { setLoading(false); }
    })();
  }, [saleId]);

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#4f46e5" /></View>;
  if (!sale) return <View style={styles.center}><Text style={{ color: '#6b7280' }}>Sale not found.</Text></View>;

  const money = (n) => `${currencySign}${(Number(n) || 0).toFixed(2)}`;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <View style={styles.card}>
        <Text style={styles.title}>{sale.invoice_id || `Sale #${sale.id}`}</Text>
        <Text style={styles.meta}>Date: {sale.date || sale.created_at?.slice(0, 19).replace('T', ' ') || '-'}</Text>
        <Text style={styles.meta}>Customer: {sale.customer?.name || sale.customer_name || 'Walk-in'}</Text>
        <Text style={styles.meta}>Status: {sale.status || 'completed'}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Items</Text>
        {items.length === 0 ? <Text style={styles.meta}>No items</Text> : items.map((it, idx) => (
          <View key={it.id || idx} style={styles.itemRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemName}>{it.stock_name || it.product?.name || it.name || `Item ${idx + 1}`}</Text>
              <Text style={styles.meta}>Qty: {it.sale_stock || it.quantity || 0} × {money(it.subtotal && (it.sale_stock || it.quantity) ? (Number(it.subtotal) / Number(it.sale_stock || it.quantity)) : (it.price || 0))}</Text>
            </View>
            <Text style={styles.itemTotal}>{money(it.subtotal || it.total || 0)}</Text>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Row label="Subtotal" value={money(sale.net_price ?? sale.subtotal)} />
        <Row label="VAT" value={money(sale.vat_amount)} />
        <Row label="Discount" value={money(sale.discount_amount)} />
        <Row label="Grand Total" value={money(sale.grand_total ?? sale.total)} bold />
        <Row label="Paid" value={money(sale.paid_amount)} />
        <Row label="Due" value={money((sale.grand_total || sale.total || 0) - (sale.paid_amount || 0))} highlight />
      </View>
    </ScrollView>
  );
}

function Row({ label, value, bold, highlight }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.rowLabel, bold && styles.bold]}>{label}</Text>
      <Text style={[styles.rowValue, bold && styles.bold, highlight && { color: '#dc2626' }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#e5e7eb' },
  title: { fontSize: 20, fontWeight: '700', color: '#111827', marginBottom: 6 },
  meta: { fontSize: 13, color: '#6b7280', marginTop: 3 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#111827', marginBottom: 10 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  itemName: { fontSize: 14, fontWeight: '600', color: '#111827' },
  itemTotal: { fontSize: 14, fontWeight: '700', color: '#111827' },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  rowLabel: { fontSize: 14, color: '#6b7280' },
  rowValue: { fontSize: 14, color: '#111827', fontWeight: '500' },
  bold: { fontWeight: '800', color: '#111827', fontSize: 16 },
});
