import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput,
  ActivityIndicator, Alert, useWindowDimensions, ScrollView, Modal,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useConfig } from '../context/ConfigContext';
import { fetchDashboardCategories, fetchProductsByCategory, checkout, fetchCustomers } from '../api/client';

const money = (n) => (Number(n) || 0).toFixed(2);

export default function PosScreen() {
  const { width } = useWindowDimensions();
  const isWide = width >= 900;
  const { currencySign, vatPercentage, projectName } = useConfig();

  const [categories, setCategories] = useState([]);
  const [activeCat, setActiveCat] = useState(null);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [loadingCats, setLoadingCats] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [cart, setCart] = useState([]);
  const [discount, setDiscount] = useState('0');
  const [paidAmount, setPaidAmount] = useState('');
  const [checkingOut, setCheckingOut] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [showCustomerPicker, setShowCustomerPicker] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');
  const [showCartModal, setShowCartModal] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoadingCats(true);
    try {
      const data = await fetchDashboardCategories();
      const list = Array.isArray(data) ? data : data?.categories || data?.data || [];
      setCategories(list);
      setActiveCat((prev) => prev || (list.length > 0 ? list[0].id : null));
    } catch (e) {
      Alert.alert('Error', e?.message || 'Failed to load categories');
    } finally { setLoadingCats(false); }
  }, []);

  const loadProducts = useCallback(async (catId) => {
    if (!catId) return;
    setLoadingProducts(true);
    try {
      const data = await fetchProductsByCategory(catId);
      const list = Array.isArray(data) ? data : data?.stocks || data?.data || [];
      setProducts(list);
    } catch (e) {
      Alert.alert('Error', e?.message || 'Failed to load products');
    } finally { setLoadingProducts(false); }
  }, []);

  useEffect(() => { loadCategories(); }, []);
  useEffect(() => { if (activeCat) loadProducts(activeCat); }, [activeCat]);

  useEffect(() => {
    (async () => {
      try {
        const data = await fetchCustomers({ per_page: 100 });
        const list = Array.isArray(data) ? data : data?.data || data?.customers || [];
        setCustomers(list);
      } catch (_) {}
    })();
  }, []);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter((s) => {
      const name = (s.product?.name || '').toLowerCase();
      const sku = (s.product?.sku || '').toLowerCase();
      const barcode = (s.product?.barcode || '').toLowerCase();
      const batch = (s.batch || '').toLowerCase();
      return name.includes(q) || sku.includes(q) || barcode.includes(q) || batch.includes(q);
    });
  }, [products, search]);

  const addToCart = (stock) => {
    const stockQty = Number(stock.quantity) || 0;
    if (stockQty <= 0) { Alert.alert('Out of stock', 'This item has no available stock.'); return; }
    setCart((prev) => {
      const existing = prev.find((i) => i.stock_id === stock.id);
      if (existing) {
        if (existing.qty >= stockQty) { Alert.alert('Stock limit', `Only ${stockQty} available.`); return prev; }
        return prev.map((i) => i.stock_id === stock.id ? { ...i, qty: i.qty + 1 } : i);
      }
      return [...prev, {
        stock_id: stock.id,
        name: stock.product?.name || 'Unknown',
        price: parseFloat(stock.sale_price || 0),
        qty: 1,
        maxQty: stockQty,
        vat_code: stock.vat_code || null,
        vat_rate: stock.vat_rate,
      }];
    });
  };

  const updateQty = (stockId, delta) => {
    setCart((prev) => prev.map((i) => {
      if (i.stock_id !== stockId) return i;
      const next = i.qty + delta;
      return { ...i, qty: Math.max(1, Math.min(next, i.maxQty)) };
    }));
  };

  const removeItem = (stockId) => setCart((prev) => prev.filter((i) => i.stock_id !== stockId));
  const clearCart = () => { setCart([]); setDiscount('0'); setPaidAmount(''); setSelectedCustomer(null); };

  const subtotal = useMemo(() => cart.reduce((s, i) => s + i.price * i.qty, 0), [cart]);
  const discountAmount = useMemo(() => {
    const d = Math.min(Math.max(parseFloat(discount) || 0, 0), 100);
    return subtotal * (d / 100);
  }, [subtotal, discount]);

  const vatAmount = useMemo(() => {
    // Approximate VAT like web POS: per-line split after discount
    let remaining = discountAmount;
    return cart.reduce((sum, item, idx) => {
      const gross = item.price * item.qty;
      const share = idx === cart.length - 1 ? remaining : discountAmount * (subtotal > 0 ? gross / subtotal : 0);
      const lineDiscount = Math.max(0, Math.min(share, remaining, gross));
      remaining -= lineDiscount;
      const netLine = Math.max(0, gross - lineDiscount);
      const rate = (item.vat_rate !== null && item.vat_rate !== undefined && item.vat_rate !== '')
        ? (parseFloat(item.vat_rate) || 0)
        : (parseFloat(vatPercentage) || 0);
      const net = netLine / (1 + rate / 100);
      return sum + (netLine - net);
    }, 0);
  }, [cart, discountAmount, subtotal, vatPercentage]);

  const grandTotal = Math.max(0, subtotal - discountAmount);
  const netAmount = grandTotal - vatAmount;
  const paid = Math.min(Math.max(parseFloat(paidAmount) || 0, 0), grandTotal);
  const due = Math.max(0, grandTotal - paid);

  useEffect(() => { setPaidAmount(grandTotal > 0 ? grandTotal.toFixed(2) : ''); }, [grandTotal]);

  const handleCheckout = async () => {
    if (cart.length === 0) { Alert.alert('Cart empty', 'Add products before checkout.'); return; }
    setCheckingOut(true);
    try {
      const payload = {
        customer_id: selectedCustomer?.id || null,
        subtotal: Number(subtotal.toFixed(2)),
        vat_amount: Number(vatAmount.toFixed(2)),
        tax_amount: 0,
        discount_amount: Number(discountAmount.toFixed(2)),
        paid_amount: Number(paid.toFixed(2)),
        total: Number(grandTotal.toFixed(2)),
        items: cart.map((i) => ({
          fk_stock_id: i.stock_id,
          sale_stock: i.qty,
          subtotal: Number((i.price * i.qty).toFixed(2)),
        })),
      };
      const res = await checkout(payload);
      Alert.alert('Sale completed', `Invoice: ${res?.invoice_id || res?.sale?.invoice_id || 'Saved'}`);
      clearCart();
      loadProducts(activeCat);
    } catch (e) {
      Alert.alert('Checkout failed', e?.message || 'Please try again.');
    } finally { setCheckingOut(false); }
  };

  const cartCount = cart.reduce((s, i) => s + i.qty, 0);

  const renderProduct = ({ item }) => {
    const name = item.product?.name || 'Unknown';
    const price = parseFloat(item.sale_price || 0);
    const qty = Number(item.quantity) || 0;
    const inCart = cart.find((c) => c.stock_id === item.id)?.qty || 0;
    return (
      <TouchableOpacity style={styles.productCard} onPress={() => addToCart(item)} activeOpacity={0.8}>
        <View style={styles.productTop}>
          <View style={styles.productIcon}><Ionicons name="cube-outline" size={28} color="#6366f1" /></View>
          {inCart > 0 && <View style={styles.badge}><Text style={styles.badgeText}>{inCart}</Text></View>}
        </View>
        <Text style={styles.productName} numberOfLines={2}>{name}</Text>
        <Text style={styles.productMeta} numberOfLines={1}>{item.batch ? `Batch: ${item.batch}` : (item.product?.sku || ' ')}</Text>
        <View style={styles.productBottom}>
          <Text style={styles.productPrice}>{currencySign}{money(price)}</Text>
          <Text style={[styles.stockText, qty <= 5 && styles.stockLow]}>{qty} left</Text>
        </View>
      </TouchableOpacity>
    );
  };

  const CartPanel = () => (
    <View style={styles.cartPanel}>
      <View style={styles.cartHeader}>
        <Text style={styles.cartTitle}>Current Sale</Text>
        {cart.length > 0 && (
          <TouchableOpacity onPress={clearCart}><Text style={styles.clearText}>Clear</Text></TouchableOpacity>
        )}
      </View>

      <TouchableOpacity style={styles.customerSelector} onPress={() => setShowCustomerPicker(true)}>
        <Ionicons name="person-outline" size={18} color="#4f46e5" />
        <Text style={styles.customerSelectorText} numberOfLines={1}>
          {selectedCustomer ? selectedCustomer.name : 'Walk-in customer (tap to select)'}
        </Text>
        {selectedCustomer && (
          <TouchableOpacity onPress={() => setSelectedCustomer(null)} style={{ padding: 4 }}>
            <Ionicons name="close-circle" size={18} color="#9ca3af" />
          </TouchableOpacity>
        )}
      </TouchableOpacity>

      <ScrollView style={styles.cartItems} contentContainerStyle={{ paddingBottom: 8 }}>
        {cart.length === 0 ? (
          <View style={styles.emptyCart}>
            <Ionicons name="cart-outline" size={44} color="#cbd5e1" />
            <Text style={styles.emptyCartText}>Cart is empty</Text>
            <Text style={styles.emptyCartHint}>Tap products to add them</Text>
          </View>
        ) : cart.map((item) => (
          <View key={item.stock_id} style={styles.cartItem}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cartItemName} numberOfLines={1}>{item.name}</Text>
              <Text style={styles.cartItemPrice}>{currencySign}{money(item.price)} x {item.qty}</Text>
            </View>
            <View style={styles.qtyRow}>
              <TouchableOpacity style={styles.qtyBtn} onPress={() => updateQty(item.stock_id, -1)}><Ionicons name="remove" size={16} color="#374151" /></TouchableOpacity>
              <Text style={styles.qtyText}>{item.qty}</Text>
              <TouchableOpacity style={styles.qtyBtn} onPress={() => updateQty(item.stock_id, 1)}><Ionicons name="add" size={16} color="#374151" /></TouchableOpacity>
            </View>
            <Text style={styles.cartItemTotal}>{currencySign}{money(item.price * item.qty)}</Text>
            <TouchableOpacity onPress={() => removeItem(item.stock_id)} style={{ padding: 6 }}>
              <Ionicons name="trash-outline" size={18} color="#ef4444" />
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>

      <View style={styles.totals}>
        <Row label="Subtotal" value={`${currencySign}${money(subtotal)}`} />
        <View style={styles.discountRow}>
          <Text style={styles.totalLabel}>Discount %</Text>
          <TextInput
            style={styles.discountInput}
            value={discount}
            onChangeText={setDiscount}
            keyboardType="decimal-pad"
            placeholder="0"
          />
        </View>
        <Row label="Discount" value={`-${currencySign}${money(discountAmount)}`} />
        <Row label="VAT (incl.)" value={`${currencySign}${money(vatAmount)}`} muted />
        <View style={styles.divider} />
        <Row label="Total" value={`${currencySign}${money(grandTotal)}`} bold />
        <View style={styles.discountRow}>
          <Text style={styles.totalLabel}>Paid</Text>
          <TextInput
            style={styles.discountInput}
            value={paidAmount}
            onChangeText={setPaidAmount}
            keyboardType="decimal-pad"
            placeholder="0.00"
          />
        </View>
        <Row label="Due" value={`${currencySign}${money(due)}`} highlight={due > 0} />
      </View>

      <TouchableOpacity
        style={[styles.checkoutBtn, (cart.length === 0 || checkingOut) && styles.checkoutBtnDisabled]}
        onPress={handleCheckout}
        disabled={cart.length === 0 || checkingOut}
      >
        {checkingOut ? <ActivityIndicator color="#fff" /> : (
          <>
            <Ionicons name="checkmark-circle" size={20} color="#fff" />
            <Text style={styles.checkoutText}>Checkout {currencySign}{money(grandTotal)}</Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>{projectName || 'ERP POS'}</Text>
          <Text style={styles.headerSub}>Tablet Point of Sale</Text>
        </View>
        {!isWide && (
          <TouchableOpacity style={styles.cartButton} onPress={() => setShowCartModal(true)}>
            <Ionicons name="cart" size={22} color="#fff" />
            <Text style={styles.cartButtonText}>{cartCount} items · {currencySign}{money(grandTotal)}</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.body}>
        <View style={[styles.productsPane, isWide && { flex: 1.4 }]}>
          <View style={styles.searchRow}>
            <Ionicons name="search" size={18} color="#6b7280" style={{ marginRight: 8 }} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search product, SKU, barcode, batch..."
              value={search}
              onChangeText={setSearch}
              placeholderTextColor="#9ca3af"
            />
            {search ? (
              <TouchableOpacity onPress={() => setSearch('')}><Ionicons name="close-circle" size={18} color="#9ca3af" /></TouchableOpacity>
            ) : null}
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll} contentContainerStyle={styles.catScrollContent}>
            {loadingCats ? <ActivityIndicator color="#4f46e5" /> : categories.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[styles.catChip, activeCat === cat.id && styles.catChipActive]}
                onPress={() => setActiveCat(cat.id)}
              >
                <Text style={[styles.catChipText, activeCat === cat.id && styles.catChipTextActive]}>
                  {cat.name || cat.category_name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {loadingProducts ? (
            <View style={styles.center}><ActivityIndicator size="large" color="#4f46e5" /><Text style={styles.loadingText}>Loading products...</Text></View>
          ) : (
            <FlatList
              data={filteredProducts}
              keyExtractor={(item) => String(item.id)}
              renderItem={renderProduct}
              numColumns={isWide ? 3 : 2}
              key={isWide ? 'wide' : 'narrow'}
              columnWrapperStyle={{ gap: 10, paddingHorizontal: 12 }}
              contentContainerStyle={{ paddingBottom: 20, gap: 10 }}
              ListEmptyComponent={
                <View style={styles.center}><Ionicons name="cube-outline" size={44} color="#cbd5e1" /><Text style={styles.emptyText}>No products found</Text></View>
              }
            />
          )}
        </View>

        {isWide && <View style={styles.cartPane}><CartPanel /></View>}
      </View>

      {/* Cart modal for narrow screens */}
      <Modal visible={!isWide && showCartModal} animationType="slide" onRequestClose={() => setShowCartModal(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Cart</Text>
            <TouchableOpacity onPress={() => setShowCartModal(false)} style={{ padding: 8 }}>
              <Ionicons name="close" size={24} color="#111827" />
            </TouchableOpacity>
          </View>
          <CartPanel />
        </SafeAreaView>
      </Modal>

      {/* Customer picker */}
      <Modal visible={showCustomerPicker} transparent animationType="fade" onRequestClose={() => setShowCustomerPicker(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.pickerCard}>
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>Select Customer</Text>
              <TouchableOpacity onPress={() => setShowCustomerPicker(false)}><Ionicons name="close" size={22} color="#374151" /></TouchableOpacity>
            </View>
            <TextInput
              style={styles.pickerSearch}
              placeholder="Search customer..."
              value={customerSearch}
              onChangeText={setCustomerSearch}
            />
            <TouchableOpacity style={styles.walkInRow} onPress={() => { setSelectedCustomer(null); setShowCustomerPicker(false); }}>
              <Ionicons name="walk-outline" size={18} color="#4f46e5" />
              <Text style={styles.walkInText}>Walk-in customer</Text>
            </TouchableOpacity>
            <FlatList
              data={customers.filter((c) => {
                const q = customerSearch.toLowerCase();
                if (!q) return true;
                return (c.name || '').toLowerCase().includes(q) || (c.phone || '').toLowerCase().includes(q) || (c.email || '').toLowerCase().includes(q);
              })}
              keyExtractor={(item) => String(item.id)}
              style={{ maxHeight: 320 }}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.customerRow} onPress={() => { setSelectedCustomer(item); setShowCustomerPicker(false); }}>
                  <Text style={styles.customerName}>{item.name}</Text>
                  <Text style={styles.customerMeta}>{item.phone || item.email || ''}</Text>
                </TouchableOpacity>
              )}
              ListEmptyComponent={<Text style={{ padding: 16, color: '#6b7280', textAlign: 'center' }}>No customers found</Text>}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function Row({ label, value, bold, muted, highlight }) {
  return (
    <View style={styles.totalRow}>
      <Text style={[styles.totalLabel, bold && styles.totalLabelBold, muted && styles.muted]}>{label}</Text>
      <Text style={[styles.totalValue, bold && styles.totalValueBold, muted && styles.muted, highlight && { color: '#dc2626' }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f3f4f6' },
  header: { backgroundColor: '#4f46e5', paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: '700' },
  headerSub: { color: '#c7d2fe', fontSize: 12, marginTop: 2 },
  cartButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#4338ca', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, gap: 8 },
  cartButtonText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  body: { flex: 1, flexDirection: 'row' },
  productsPane: { flex: 1, paddingTop: 10 },
  cartPane: { width: 380, borderLeftWidth: 1, borderLeftColor: '#e5e7eb', backgroundColor: '#fff' },
  searchRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', marginHorizontal: 12, marginBottom: 10, borderRadius: 10, paddingHorizontal: 12, borderWidth: 1, borderColor: '#e5e7eb', height: 46 },
  searchInput: { flex: 1, fontSize: 14, color: '#111827' },
  catScroll: { flexGrow: 0, flexShrink: 0, marginBottom: 8 },
  catScrollContent: { paddingHorizontal: 12, alignItems: 'center' },
  catChip: { paddingHorizontal: 14, paddingVertical: 6, backgroundColor: '#fff', borderRadius: 20, marginRight: 8, borderWidth: 1, borderColor: '#e5e7eb' },
  catChipActive: { backgroundColor: '#4f46e5', borderColor: '#4f46e5' },
  catChipText: { color: '#374151', fontSize: 13, fontWeight: '600' },
  catChipTextActive: { color: '#fff' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  loadingText: { marginTop: 10, color: '#6b7280' },
  emptyText: { marginTop: 10, color: '#6b7280', fontSize: 15 },
  productCard: { flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 12, marginBottom: 2, borderWidth: 1, borderColor: '#e5e7eb', minHeight: 140 },
  productTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  productIcon: { width: 44, height: 44, borderRadius: 10, backgroundColor: '#eef2ff', alignItems: 'center', justifyContent: 'center' },
  badge: { backgroundColor: '#4f46e5', borderRadius: 10, minWidth: 20, paddingHorizontal: 6, paddingVertical: 2, alignItems: 'center' },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  productName: { fontSize: 14, fontWeight: '600', color: '#111827', marginTop: 10, minHeight: 36 },
  productMeta: { fontSize: 11, color: '#6b7280', marginTop: 2 },
  productBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  productPrice: { fontSize: 15, fontWeight: '700', color: '#4f46e5' },
  stockText: { fontSize: 11, color: '#059669', fontWeight: '600' },
  stockLow: { color: '#dc2626' },

  cartPanel: { flex: 1, backgroundColor: '#fff' },
  cartHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  cartTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
  clearText: { color: '#ef4444', fontWeight: '600' },
  customerSelector: { flexDirection: 'row', alignItems: 'center', gap: 8, margin: 12, padding: 12, backgroundColor: '#f8fafc', borderRadius: 10, borderWidth: 1, borderColor: '#e5e7eb' },
  customerSelectorText: { flex: 1, color: '#374151', fontSize: 13 },
  cartItems: { flex: 1, paddingHorizontal: 12 },
  emptyCart: { alignItems: 'center', paddingVertical: 40 },
  emptyCartText: { color: '#6b7280', fontSize: 15, fontWeight: '600', marginTop: 8 },
  emptyCartHint: { color: '#9ca3af', fontSize: 12, marginTop: 4 },
  cartItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f3f4f6', gap: 8 },
  cartItemName: { fontSize: 13, fontWeight: '600', color: '#111827' },
  cartItemPrice: { fontSize: 11, color: '#6b7280', marginTop: 2 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  qtyBtn: { width: 28, height: 28, borderRadius: 8, backgroundColor: '#f3f4f6', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#e5e7eb' },
  qtyText: { minWidth: 18, textAlign: 'center', fontWeight: '700', color: '#111827' },
  cartItemTotal: { width: 68, textAlign: 'right', fontWeight: '700', color: '#111827', fontSize: 13 },
  totals: { padding: 16, borderTopWidth: 1, borderTopColor: '#e5e7eb', backgroundColor: '#fafafa' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  totalLabel: { fontSize: 13, color: '#6b7280' },
  totalValue: { fontSize: 13, color: '#111827', fontWeight: '500' },
  totalLabelBold: { fontSize: 16, fontWeight: '700', color: '#111827' },
  totalValueBold: { fontSize: 18, fontWeight: '800', color: '#4f46e5' },
  muted: { color: '#9ca3af' },
  divider: { height: 1, backgroundColor: '#e5e7eb', marginVertical: 8 },
  discountRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  discountInput: { width: 90, borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, textAlign: 'right', fontSize: 13, backgroundColor: '#fff' },
  checkoutBtn: { margin: 16, marginTop: 0, backgroundColor: '#16a34a', borderRadius: 12, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  checkoutBtnDisabled: { opacity: 0.5 },
  checkoutText: { color: '#fff', fontSize: 16, fontWeight: '800' },

  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#111827' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 20 },
  pickerCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16, maxHeight: '80%' },
  pickerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  pickerTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
  pickerSearch: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 10 },
  walkInRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  walkInText: { color: '#4f46e5', fontWeight: '600' },
  customerRow: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  customerName: { fontSize: 14, fontWeight: '600', color: '#111827' },
  customerMeta: { fontSize: 12, color: '#6b7280', marginTop: 2 },
});
