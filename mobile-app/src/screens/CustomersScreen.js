import React, { useCallback, useState } from 'react';
import {
  View, Text, FlatList, StyleSheet, ActivityIndicator, RefreshControl,
  TextInput, TouchableOpacity, Modal, Alert,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { fetchCustomers, saveCustomer } from '../api/client';

export default function CustomersScreen() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', address: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchCustomers({ search, per_page: 100 });
      const list = Array.isArray(data) ? data : data?.data || data?.customers || [];
      setCustomers(list);
    } catch (e) {
      console.log('Customers load error', e?.message);
    } finally { setLoading(false); }
  }, [search]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onSave = async () => {
    if (!form.name.trim() || !form.email.trim()) {
      Alert.alert('Missing fields', 'Name and email are required.');
      return;
    }
    setSaving(true);
    try {
      await saveCustomer(form);
      setShowAdd(false);
      setForm({ name: '', email: '', phone: '', address: '' });
      load();
      Alert.alert('Success', 'Customer created.');
    } catch (e) {
      Alert.alert('Error', e?.message || 'Failed to create customer.');
    } finally { setSaving(false); }
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.avatar}><Text style={styles.avatarText}>{(item.name || '?').charAt(0).toUpperCase()}</Text></View>
      <View style={{ flex: 1 }}>
        <Text style={styles.name}>{item.name}</Text>
        <Text style={styles.meta}>{item.phone || item.email || '-'}</Text>
        {item.email && item.phone ? <Text style={styles.metaSmall}>{item.email}</Text> : null}
      </View>
      <View style={[styles.pill, item.status === 'active' ? styles.pillActive : styles.pillInactive]}>
        <Text style={[styles.pillText, item.status === 'active' ? styles.pillTextActive : styles.pillTextInactive]}>{item.status || 'active'}</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.searchRow}>
          <Ionicons name="search" size={18} color="#6b7280" />
          <TextInput style={styles.searchInput} placeholder="Search customers..." value={search} onChangeText={setSearch} placeholderTextColor="#9ca3af" />
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowAdd(true)}>
          <Ionicons name="add" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      {loading && customers.length === 0 ? (
        <View style={styles.center}><ActivityIndicator size="large" color="#4f46e5" /></View>
      ) : (
        <FlatList
          data={customers}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 12 }}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
          ListEmptyComponent={<View style={styles.center}><Text style={styles.empty}>No customers found</Text></View>}
        />
      )}

      <Modal visible={showAdd} animationType="slide" onRequestClose={() => setShowAdd(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: '#f3f4f6' }}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add Customer</Text>
            <TouchableOpacity onPress={() => setShowAdd(false)}><Ionicons name="close" size={24} color="#111827" /></TouchableOpacity>
          </View>
          <View style={{ padding: 16 }}>
            <Label text="Name *" />
            <TextInput style={styles.input} value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} placeholder="Customer name" />
            <Label text="Email *" />
            <TextInput style={styles.input} value={form.email} onChangeText={(v) => setForm({ ...form, email: v })} placeholder="email@example.com" autoCapitalize="none" keyboardType="email-address" />
            <Label text="Phone" />
            <TextInput style={styles.input} value={form.phone} onChangeText={(v) => setForm({ ...form, phone: v })} placeholder="Phone number" keyboardType="phone-pad" />
            <Label text="Address" />
            <TextInput style={[styles.input, { height: 80, textAlignVertical: 'top' }]} value={form.address} onChangeText={(v) => setForm({ ...form, address: v })} placeholder="Address" multiline />

            <TouchableOpacity style={[styles.saveBtn, saving && { opacity: 0.7 }]} onPress={onSave} disabled={saving}>
              {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Save Customer</Text>}
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

function Label({ text }) {
  return <Text style={styles.label}>{text}</Text>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  topRow: { flexDirection: 'row', padding: 12, gap: 10 },
  searchRow: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 10, paddingHorizontal: 12, borderWidth: 1, borderColor: '#e5e7eb', height: 46, gap: 8 },
  searchInput: { flex: 1, fontSize: 14, color: '#111827' },
  addBtn: { width: 46, height: 46, borderRadius: 10, backgroundColor: '#4f46e5', alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e5e7eb', gap: 12 },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#e0e7ff', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#4f46e5', fontWeight: '800', fontSize: 16 },
  name: { fontSize: 15, fontWeight: '700', color: '#111827' },
  meta: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  metaSmall: { fontSize: 11, color: '#9ca3af', marginTop: 1 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  pillActive: { backgroundColor: '#ecfdf5' },
  pillInactive: { backgroundColor: '#fef2f2' },
  pillText: { fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
  pillTextActive: { color: '#059669' },
  pillTextInactive: { color: '#dc2626' },
  center: { padding: 40, alignItems: 'center' },
  empty: { color: '#6b7280' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#111827' },
  label: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6, marginTop: 10 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#d1d5db', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: '#111827' },
  saveBtn: { backgroundColor: '#4f46e5', borderRadius: 10, paddingVertical: 14, alignItems: 'center', marginTop: 20 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
