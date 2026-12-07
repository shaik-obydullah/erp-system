import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, RefreshControl, TextInput } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { fetchSales } from '../api/client';
import { useConfig } from '../context/ConfigContext';

export default function SalesScreen({ navigation }) {
  const { currencySign } = useConfig();
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchSales({ per_page: 50, search });
      const list = Array.isArray(data) ? data : data?.data || data?.sales || [];
      setSales(list);
    } catch (e) {
      console.log('Sales load error', e?.message);
    } finally { setLoading(false); }
  }, [search]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const renderItem = ({ item }) => (
    <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('SaleDetail', { saleId: item.id, invoice: item.invoice_id })}>
      <View style={{ flex: 1 }}>
        <Text style={styles.invoice}>{item.invoice_id || `Sale #${item.id}`}</Text>
        <Text style={styles.meta}>{item.customer?.name || 'Walk-in'} · {item.date || item.created_at?.slice(0, 10) || ''}</Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={styles.amount}>{currencySign}{Number(item.grand_total || 0).toFixed(2)}</Text>
        <Text style={[styles.status, (item.status === 'completed' || item.status === 'paid') && styles.statusPaid]}>{item.status || 'completed'}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color="#9ca3af" style={{ marginLeft: 8 }} />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.searchRow}>
        <Ionicons name="search" size={18} color="#6b7280" />
        <TextInput style={styles.searchInput} placeholder="Search invoice..." value={search} onChangeText={setSearch} placeholderTextColor="#9ca3af" />
      </View>
      {loading && sales.length === 0 ? (
        <View style={styles.center}><ActivityIndicator size="large" color="#4f46e5" /></View>
      ) : (
        <FlatList
          data={sales}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 12 }}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
          ListEmptyComponent={<View style={styles.center}><Text style={styles.empty}>No sales found</Text></View>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  searchRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', margin: 12, marginBottom: 0, borderRadius: 10, paddingHorizontal: 12, borderWidth: 1, borderColor: '#e5e7eb', height: 44, gap: 8 },
  searchInput: { flex: 1, fontSize: 14, color: '#111827' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e5e7eb' },
  invoice: { fontSize: 15, fontWeight: '700', color: '#111827' },
  meta: { fontSize: 12, color: '#6b7280', marginTop: 4 },
  amount: { fontSize: 15, fontWeight: '700', color: '#4f46e5' },
  status: { fontSize: 11, color: '#6b7280', marginTop: 4, textTransform: 'capitalize' },
  statusPaid: { color: '#059669' },
  center: { padding: 40, alignItems: 'center' },
  empty: { color: '#6b7280' },
});
