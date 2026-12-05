import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { api, extractError } from '../api/client';
import { useAppTheme } from '../context/ThemeContext';
import { COLORS, RADIUS, SHADOWS } from '../theme/theme';

export const UPI_PLATFORMS = [
  { key: 'PHONEPE', label: 'PhonePe', short: 'Pe', color: '#5F259F', scheme: 'phonepe://pay' },
  { key: 'GOOGLE_PAY', label: 'Google Pay', short: 'GPay', color: '#1A73E8', scheme: 'tez://upi/pay' },
  { key: 'PAYTM', label: 'Paytm', short: 'Paytm', color: '#002970', scheme: 'paytmmp://pay' },
  { key: 'BHIM', label: 'BHIM UPI', short: 'BHIM', color: '#F58220', scheme: 'upi://pay' },
  { key: 'UPI_OTHER', label: 'Any UPI App', short: 'UPI', color: '#16181C', scheme: 'upi://pay' },
];

export function formatRupees(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export function formatReceiptDateTime(iso) {
  const parsed = iso ? new Date(iso) : new Date();
  if (Number.isNaN(parsed.getTime())) return 'Recent';
  const dd = String(parsed.getDate()).padStart(2, '0');
  const mm = String(parsed.getMonth() + 1).padStart(2, '0');
  const yyyy = parsed.getFullYear();
  const hh = String(parsed.getHours()).padStart(2, '0');
  const min = String(parsed.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy}  ${hh}:${min}`;
}

export function getPlatformMeta(platformKey, mode) {
  if (mode === 'CASH' || platformKey === 'CASH_COUNTER') {
    return { key: 'CASH_COUNTER', label: 'Cash', short: 'CASH', color: '#1E824C' };
  }
  return UPI_PLATFORMS.find((p) => p.key === platformKey) || UPI_PLATFORMS[4];
}

export function buildUpiUri({ upiId, upiName, amount, orderNumber, txRef, platformKey }) {
  const payee = upiId || 'jmjweldingworks@oksbi';
  const name = upiName || 'J M J Welding Works';
  const amt = Number(amount || 0).toFixed(2);
  const note = `Payment for ${orderNumber || 'JMJ Order'}`;
  const qs =
    `pa=${encodeURIComponent(payee)}` +
    `&pn=${encodeURIComponent(name)}` +
    `&am=${encodeURIComponent(amt)}` +
    `&cu=INR` +
    `&tn=${encodeURIComponent(note)}` +
    `&tr=${encodeURIComponent(txRef || 'JMJ' + Date.now())}`;

  const plat = UPI_PLATFORMS.find((p) => p.key === platformKey);
  const baseScheme = plat?.scheme || 'upi://pay';
  return {
    primaryUri: `${baseScheme}?${qs}`,
    fallbackUri: `upi://pay?${qs}`,
  };
}

function ReceiptBarcode({ code = 'JMJ-RCP-000001' }) {
  const bars = useMemo(() => {
    const clean = String(code || 'JMJ-RCP-000001');
    const out = [];
    let x = 2;
    for (let i = 0; i < 42; i++) {
      const ch = clean.charCodeAt(i % clean.length);
      const w = ((ch + i * 7) % 3) + 1.2;
      const gap = ((ch * 3 + i) % 2) + 1.4;
      out.push({ x, w });
      x += w + gap;
    }
    return { items: out, totalWidth: Math.ceil(x + 2) };
  }, [code]);

  return (
    <Svg
      width="100%"
      height={46}
      viewBox={`0 0 ${bars.totalWidth} 46`}
      preserveAspectRatio="none"
    >
      {bars.items.map((bar, idx) => (
        <Rect key={idx} x={bar.x} y={2} width={bar.w} height={42} fill="#1B1B1B" />
      ))}
    </Svg>
  );
}

/**
 * Tactile Vintage/Thermal Receipt Invoice inspired by uploaded receipt design.
 */
export function ReceiptInvoiceModal({ visible, payment, onClose }) {
  if (!payment) return null;

  const shortNo = String(payment.receiptNumber || '').replace('JMJ-RCP-', '') || String(payment.id || '000001').padStart(6, '0');
  const statusUpper = String(payment.status || 'CONFIRMED');
  const isConfirmed = statusUpper === 'CONFIRMED';
  const isPending = statusUpper === 'PENDING_VERIFICATION';
  const platformMeta = getPlatformMeta(payment.paymentPlatform, payment.paymentMode);

  const workshopPhoneClean =
    payment.workshopPhone && !String(payment.workshopPhone).startsWith('[')
      ? payment.workshopPhone
      : '9379671231';

  const shareMessage =
    `JMJ WELDING WORKS — Payment Receipt\n` +
    `Receipt No: ${payment.receiptNumber}\n` +
    `Date: ${formatReceiptDateTime(payment.paidAt)}\n` +
    `Order: ${payment.orderNumber} (${payment.orderTitle || 'Custom Fabrication'})\n` +
    `Customer: ${payment.customerName || '-'}\n` +
    `Mode: ${payment.paymentMode === 'CASH' ? 'Cash Counter' : `Online (${platformMeta.label})`}\n` +
    `Paid Now: ${formatRupees(payment.amount)}\n` +
    `Total Paid: ${formatRupees(payment.orderPaidAmount)}\n` +
    `Remaining Balance: ${formatRupees(payment.orderBalanceAfter)}\n` +
    `Ref: ${payment.transactionReference || '-'}\n` +
    `Status: ${isConfirmed ? 'PAID & CONFIRMED' : isPending ? 'PENDING WORKSHOP VERIFICATION' : 'REJECTED'}`;

  const handlePrintOrSave = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const win = window.open('', '_blank', 'width=440,height=720');
      if (win) {
        win.document.write(`<!doctype html><html><head><title>Receipt ${payment.receiptNumber}</title>
          <style>
            body{font-family:monospace;background:#f3f2ee;padding:24px;display:flex;justify-content:center}
            .paper{background:#f5f2ea;color:#1b1b1b;width:360px;padding:26px 22px;border:1px solid #d9d3c5;box-shadow:0 12px 30px rgba(0,0,0,.14)}
            .top{display:flex;justify-content:space-between;font-weight:800;font-size:15px}
            .red{color:#d13b2f}.brand{text-align:center;font-family:Georgia,serif;font-style:italic;font-size:26px;font-weight:800;margin:10px 0 4px}
            .sub{text-align:center;font-size:11px;color:#4a4a4a;margin-bottom:12px}
            .dash{border-top:2px dashed #3a3a3a;margin:10px 0}
            .row{display:flex;justify-content:space-between;font-size:12px;margin:7px 0;gap:8px}
            .tot{display:flex;justify-content:space-between;font-size:19px;font-weight:900;margin:10px 0}
            .thx{text-align:center;font-family:Georgia,serif;font-style:italic;font-size:24px;font-weight:800;margin:12px 0 6px}
            .foot{display:flex;justify-content:space-between;font-size:11px;color:#4a4a4a;margin-top:10px}
            @media print{body{background:#fff;padding:0}.paper{box-shadow:none;border:none}}
          </style></head><body><div class="paper">
            <div class="top"><span class="red">RECEIPT</span><span>No. ${shortNo}</span></div>
            <div class="brand red">JMJ Welding Works</div>
            <div class="sub">/Custom Steel &amp; Metal Fabrication • Sira/</div>
            <div class="dash"></div>
            <div class="row"><span>DATE: ${formatReceiptDateTime(payment.paidAt)}</span><span>${isConfirmed ? 'CONFIRMED' : statusUpper}</span></div>
            <div class="dash"></div>
            <div class="row"><span>Order (${payment.orderNumber})</span><span>${formatRupees(payment.orderTotalAmount)}</span></div>
            <div class="row"><span>${payment.orderTitle || 'Fabrication Job'}</span><span>${payment.customerName || ''}</span></div>
            <div class="row"><span>Platform (${payment.paymentMode})</span><span>${platformMeta.label}</span></div>
            <div class="row"><span>Ref / UTR</span><span>${payment.transactionReference || '-'}</span></div>
            <div class="row"><span>Total Paid Till Date</span><span>${formatRupees(payment.orderPaidAmount)}</span></div>
            <div class="row"><span>Remaining Balance</span><span>${formatRupees(payment.orderBalanceAfter)}</span></div>
            <div class="dash"></div>
            <div class="tot"><span>PAID NOW:</span><span>${formatRupees(payment.amount)}</span></div>
            <div class="sub" style="margin-top:12px;letter-spacing:1.4px">${payment.receiptNumber}</div>
            <div class="thx red">Thank You!</div>
            <div class="foot"><span>tel: ${workshopPhoneClean}</span><span>JMJWELDINGWORKS</span></div>
          </div><script>window.onload=function(){window.print();}</script></body></html>`);
        win.document.close();
      }
      return;
    }
    Share.share({ message: shareMessage, title: `Receipt ${payment.receiptNumber}` }).catch(() => {});
  };

  const handleShare = async () => {
    try {
      await Share.share({ message: shareMessage, title: `Receipt ${payment.receiptNumber}` });
    } catch {
      // cancelled
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.receiptOuter} onPress={(e) => e.stopPropagation?.()}>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 8 }}>
            <View style={styles.paperCard}>
              <View style={styles.paperTopRow}>
                <Text style={styles.paperTagRed}>RECEIPT</Text>
                <Text style={styles.paperNo}>No. {shortNo}</Text>
              </View>

              <Text style={styles.paperBrand}>JMJ Welding Works</Text>
              <Text style={styles.paperMotto}>/Custom Steel &amp; Metal Fabrication • Sira/</Text>

              <View style={styles.dashedLine} />
              <View style={styles.paperMetaRow}>
                <Text style={styles.paperDate}>DATE: {formatReceiptDateTime(payment.paidAt)}</Text>
                <View
                  style={[
                    styles.paperStatusPill,
                    isConfirmed
                      ? styles.paperStatusOk
                      : isPending
                        ? styles.paperStatusPending
                        : styles.paperStatusRejected,
                  ]}
                >
                  <Text style={styles.paperStatusText}>
                    {isConfirmed ? 'PAID' : isPending ? 'PENDING CASH' : 'REJECTED'}
                  </Text>
                </View>
              </View>
              <View style={styles.dashedLine} />

              <View style={{ gap: 9, paddingVertical: 6 }}>
                <View style={styles.leaderRow}>
                  <Text style={styles.leaderLeft} numberOfLines={2}>
                    {payment.orderNumber} • {payment.orderTitle || 'Custom Fabrication'}
                  </Text>
                  <Text style={styles.leaderDots} numberOfLines={1}>
                    ................................
                  </Text>
                  <Text style={styles.leaderRight}>{formatRupees(payment.orderTotalAmount)}</Text>
                </View>

                <View style={styles.leaderRow}>
                  <Text style={styles.leaderLeft}>Customer ({payment.customerName || 'Client'})</Text>
                  <Text style={styles.leaderDots} numberOfLines={1}>
                    ................................
                  </Text>
                  <Text style={styles.leaderRight}>{payment.customerMobile || '-'}</Text>
                </View>

                <View style={styles.leaderRow}>
                  <Text style={styles.leaderLeft}>
                    Method ({payment.paymentMode === 'CASH' ? 'Direct Cash' : 'Online UPI'})
                  </Text>
                  <Text style={styles.leaderDots} numberOfLines={1}>
                    ................................
                  </Text>
                  <Text style={styles.leaderRight}>{platformMeta.label}</Text>
                </View>

                <View style={styles.leaderRow}>
                  <Text style={styles.leaderLeft}>Transaction Ref / UTR</Text>
                  <Text style={styles.leaderDots} numberOfLines={1}>
                    ................................
                  </Text>
                  <Text style={styles.leaderRight}>{payment.transactionReference || '-'}</Text>
                </View>

                <View style={styles.leaderRow}>
                  <Text style={styles.leaderLeft}>Total Paid Till Date</Text>
                  <Text style={styles.leaderDots} numberOfLines={1}>
                    ................................
                  </Text>
                  <Text style={styles.leaderRight}>{formatRupees(payment.orderPaidAmount)}</Text>
                </View>

                <View style={styles.leaderRow}>
                  <Text style={styles.leaderLeft}>Remaining Balance Due</Text>
                  <Text style={styles.leaderDots} numberOfLines={1}>
                    ................................
                  </Text>
                  <Text style={styles.leaderRight}>{formatRupees(payment.orderBalanceAfter)}</Text>
                </View>
              </View>

              <View style={styles.dashedLine} />

              <View style={styles.paperTotalRow}>
                <Text style={styles.paperTotalLabel}>TOTAL PAID NOW:</Text>
                <Text style={styles.paperTotalValue}>{formatRupees(payment.amount)}</Text>
              </View>

              <View style={styles.barcodeBox}>
                <ReceiptBarcode code={`${payment.receiptNumber}-${payment.transactionReference || ''}`} />
                <Text style={styles.barcodeCaption}>{payment.receiptNumber}</Text>
              </View>

              <Text style={styles.thankYouText}>Thank You!</Text>

              <View style={styles.paperBottomMeta}>
                <Text style={styles.paperBottomText}>
                  tel: {workshopPhoneClean}
                </Text>
                <Text style={styles.paperBottomText}>JMJWELDINGWORKS</Text>
              </View>
            </View>

            <View style={styles.receiptActionsRow}>
              <Pressable onPress={handlePrintOrSave} style={styles.receiptActionBtnPrimary}>
                <Ionicons name="print-outline" size={16} color="#FFFFFF" />
                <Text style={styles.receiptActionBtnTextWhite}>Print / Save PDF</Text>
              </Pressable>
              <Pressable onPress={handleShare} style={styles.receiptActionBtnSecondary}>
                <Ionicons name="share-social-outline" size={16} color={COLORS.obsidian} />
                <Text style={styles.receiptActionBtnTextDark}>Share</Text>
              </Pressable>
              <Pressable onPress={onClose} style={styles.receiptCloseBtn}>
                <Text style={styles.receiptActionBtnTextDark}>Close</Text>
              </Pressable>
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/**
 * Dual-mode Payment Modal (Cash vs Online UPI -> PhonePe / GPay / Paytm / BHIM / Other)
 */
export function PaymentCheckoutModal({
  visible,
  order,
  workshopInfo,
  isOwner = false,
  onClose,
  onSuccess,
}) {
  const { isDark, palette } = useAppTheme();

  const remainingDue = useMemo(() => {
    if (!order) return 0;
    if (order.balanceAmount !== undefined && order.balanceAmount !== null) {
      return Math.max(Number(order.balanceAmount || 0), 0);
    }
    return Math.max(Number(order.totalAmount || 0) - Number(order.paidAmount || 0), 0);
  }, [order]);

  const [amountInput, setAmountInput] = useState('');
  const [paymentMode, setPaymentMode] = useState('ONLINE'); // 'CASH' | 'ONLINE'
  const [platformKey, setPlatformKey] = useState('PHONEPE');
  const [txRef, setTxRef] = useState('');
  const [note, setNote] = useState('');
  const [redirectLaunched, setRedirectLaunched] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (visible && order) {
      const suggested = remainingDue > 0 ? String(Math.round(remainingDue)) : '';
      setAmountInput(suggested);
      setPaymentMode(isOwner ? 'CASH' : 'ONLINE');
      setPlatformKey('PHONEPE');
      setTxRef('');
      setNote('');
      setRedirectLaunched(false);
      setCopiedUpi(false);
      setErrorMsg('');
    }
  }, [visible, order, remainingDue, isOwner]);

  if (!order) return null;

  const upiId = workshopInfo?.upiId || 'jmjweldingworks@oksbi';
  const upiName = workshopInfo?.upiDisplayName || workshopInfo?.workshopName || 'J M J Welding Works';
  const parsedAmount = parseFloat(amountInput);
  const amountValid = !Number.isNaN(parsedAmount) && parsedAmount > 0 && parsedAmount <= remainingDue + 0.001;
  const selectedPlatform = UPI_PLATFORMS.find((p) => p.key === platformKey) || UPI_PLATFORMS[0];

  const handleCopyUpi = async () => {
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(upiId);
      }
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    }
  };

  const handleLaunchUpiApp = async () => {
    if (!amountValid) {
      setErrorMsg(`Enter an amount between ₹1 and ${formatRupees(remainingDue)}`);
      return;
    }
    setErrorMsg('');
    const autoRef = txRef.trim() || `UPI${Date.now().toString().slice(-10)}`;
    if (!txRef.trim()) {
      setTxRef(autoRef);
    }
    const { primaryUri, fallbackUri } = buildUpiUri({
      upiId,
      upiName,
      amount: parsedAmount,
      orderNumber: order.orderNumber,
      txRef: autoRef,
      platformKey,
    });
    setRedirectLaunched(true);
    try {
      const canOpen = Platform.OS !== 'web' ? await Linking.canOpenURL(primaryUri) : true;
      await Linking.openURL(canOpen ? primaryUri : fallbackUri);
    } catch {
      // On desktop web browsers without custom URI handlers, keep confirmation step ready cleanly
    }
  };

  const handleConfirmPayment = async () => {
    if (!amountValid) {
      setErrorMsg(`Enter a valid amount up to ${formatRupees(remainingDue)}`);
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    try {
      const payload = {
        amount: Number(parsedAmount.toFixed(2)),
        paymentMode,
        paymentPlatform: paymentMode === 'CASH' ? 'CASH_COUNTER' : platformKey,
        transactionReference: txRef.trim() || undefined,
        customerNote: note.trim() || undefined,
      };
      const res = await api.post(`/api/orders/${order.id}/payments`, payload);
      const createdPayment = res.data.data;
      onClose?.();
      onSuccess?.(createdPayment);
    } catch (err) {
      setErrorMsg(extractError(err, 'Could not record payment'));
    } finally {
      setSubmitting(false);
    }
  };

  const presets = [
    ...(remainingDue >= 5000 ? [{ label: '₹5,000', value: 5000 }] : []),
    ...(remainingDue >= 1000 ? [{ label: '25%', value: Math.max(Math.round(remainingDue * 0.25), 1) }] : []),
    ...(remainingDue >= 100 ? [{ label: '50%', value: Math.max(Math.round(remainingDue * 0.5), 1) }] : []),
    { label: 'Full Balance', value: remainingDue },
  ];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          onPress={(e) => e.stopPropagation?.()}
          style={[
            styles.checkoutCard,
            {
              backgroundColor: isDark ? '#1A1D24' : '#F8F7F3',
              borderColor: palette.cardBorder,
            },
          ]}
        >
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
            <View style={styles.checkoutHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.checkoutEyebrow}>{order.orderNumber} • PAYMENT CHECKOUT</Text>
                <Text style={[styles.checkoutTitle, { color: palette.text }]} numberOfLines={1}>
                  {isOwner ? 'Record Customer Payment' : 'Pay for Your Order'}
                </Text>
              </View>
              <Pressable onPress={onClose} style={styles.closeCircle}>
                <Ionicons name="close" size={18} color={palette.text} />
              </Pressable>
            </View>

            <View style={styles.dueBanner}>
              <View>
                <Text style={styles.dueLabel}>Remaining Balance Due</Text>
                <Text style={styles.dueValue}>{formatRupees(remainingDue)}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.dueSub}>Total: {formatRupees(order.totalAmount)}</Text>
                <Text style={styles.dueSub}>Paid: {formatRupees(order.paidAmount)}</Text>
              </View>
            </View>

            <View style={{ gap: 6 }}>
              <Text style={[styles.fieldLabel, { color: palette.textMuted }]}>
                Enter Amount You Want to Pay (₹)
              </Text>
              <View
                style={[
                  styles.amountInputWrap,
                  {
                    backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF',
                    borderColor: palette.borderSubtle,
                  },
                ]}
              >
                <Text style={[styles.rupeePrefix, { color: palette.text }]}>₹</Text>
                <TextInput
                  value={amountInput}
                  onChangeText={setAmountInput}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  placeholderTextColor={palette.textMuted}
                  style={[styles.amountInput, { color: palette.text }]}
                />
              </View>
              <View style={styles.presetRow}>
                {presets.map((p) => (
                  <Pressable
                    key={p.label}
                    onPress={() => setAmountInput(String(p.value))}
                    style={({ pressed }) => [
                      styles.presetChip,
                      isDark && { backgroundColor: 'rgba(255,255,255,0.08)', borderColor: palette.cardBorder },
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    <Text style={[styles.presetText, { color: palette.text }]}>{p.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={{ gap: 8 }}>
              <Text style={[styles.fieldLabel, { color: palette.textMuted }]}>Select Payment Option</Text>
              <View style={styles.modeGrid}>
                <Pressable
                  onPress={() => setPaymentMode('CASH')}
                  style={[
                    styles.modeOption,
                    {
                      backgroundColor:
                        paymentMode === 'CASH'
                          ? COLORS.obsidian
                          : isDark
                            ? 'rgba(255,255,255,0.06)'
                            : '#FFFFFF',
                      borderColor: paymentMode === 'CASH' ? COLORS.obsidian : palette.borderSubtle,
                    },
                  ]}
                >
                  <Ionicons
                    name="cash-outline"
                    size={20}
                    color={paymentMode === 'CASH' ? '#FFFFFF' : '#1E824C'}
                  />
                  <Text
                    style={[
                      styles.modeTitle,
                      { color: paymentMode === 'CASH' ? '#FFFFFF' : palette.text },
                    ]}
                  >
                    Cash
                  </Text>
                  <Text
                    style={[
                      styles.modeSub,
                      { color: paymentMode === 'CASH' ? 'rgba(255,255,255,0.72)' : palette.textMuted },
                    ]}
                  >
                    Workshop / Direct
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setPaymentMode('ONLINE')}
                  style={[
                    styles.modeOption,
                    {
                      backgroundColor:
                        paymentMode === 'ONLINE'
                          ? COLORS.obsidian
                          : isDark
                            ? 'rgba(255,255,255,0.06)'
                            : '#FFFFFF',
                      borderColor: paymentMode === 'ONLINE' ? COLORS.obsidian : palette.borderSubtle,
                    },
                  ]}
                >
                  <Ionicons
                    name="phone-portrait-outline"
                    size={20}
                    color={paymentMode === 'ONLINE' ? COLORS.gold : COLORS.bronze}
                  />
                  <Text
                    style={[
                      styles.modeTitle,
                      { color: paymentMode === 'ONLINE' ? '#FFFFFF' : palette.text },
                    ]}
                  >
                    Online Payment
                  </Text>
                  <Text
                    style={[
                      styles.modeSub,
                      { color: paymentMode === 'ONLINE' ? 'rgba(255,255,255,0.72)' : palette.textMuted },
                    ]}
                  >
                    PhonePe, GPay, Paytm, BHIM
                  </Text>
                </Pressable>
              </View>
            </View>

            {paymentMode === 'ONLINE' ? (
              <View style={{ gap: 10 }}>
                <Text style={[styles.fieldLabel, { color: palette.textMuted }]}>
                  Choose Online UPI Platform
                </Text>
                <View style={styles.platformGrid}>
                  {UPI_PLATFORMS.map((plat) => {
                    const active = platformKey === plat.key;
                    return (
                      <Pressable
                        key={plat.key}
                        onPress={() => setPlatformKey(plat.key)}
                        style={[
                          styles.platformCard,
                          {
                            backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF',
                            borderColor: active ? plat.color : palette.borderSubtle,
                            borderWidth: active ? 2 : 1,
                          },
                        ]}
                      >
                        <View style={[styles.platformDot, { backgroundColor: plat.color }]}>
                          <Text style={styles.platformDotText}>{plat.short}</Text>
                        </View>
                        <Text
                          style={[styles.platformLabel, { color: palette.text }]}
                          numberOfLines={1}
                        >
                          {plat.label}
                        </Text>
                        {active ? (
                          <Ionicons name="checkmark-circle" size={16} color={plat.color} />
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>

                <View
                  style={[
                    styles.upiBox,
                    {
                      backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : '#EFECE6',
                      borderColor: palette.borderSubtle,
                    },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.upiHint, { color: palette.textMuted }]}>Workshop UPI ID</Text>
                    <Text style={[styles.upiValue, { color: palette.text }]}>{upiId}</Text>
                  </View>
                  <Pressable onPress={handleCopyUpi} style={styles.copyBtn}>
                    <Ionicons name={copiedUpi ? 'checkmark' : 'copy-outline'} size={14} color="#FFFFFF" />
                    <Text style={styles.copyBtnText}>{copiedUpi ? 'Copied' : 'Copy'}</Text>
                  </Pressable>
                </View>

                {!isOwner ? (
                  <Pressable
                    onPress={handleLaunchUpiApp}
                    style={({ pressed }) => [
                      styles.upiLaunchBtn,
                      { backgroundColor: selectedPlatform.color },
                      pressed && { opacity: 0.88 },
                    ]}
                  >
                    <Ionicons name="open-outline" size={18} color="#FFFFFF" />
                    <Text style={styles.upiLaunchText}>
                      Open {selectedPlatform.label} &amp; Pay {amountValid ? formatRupees(parsedAmount) : ''}
                    </Text>
                  </Pressable>
                ) : null}

                {redirectLaunched && !isOwner ? (
                  <View style={styles.redirectBanner}>
                    <Ionicons name="information-circle-outline" size={16} color={COLORS.bronze} />
                    <Text style={[styles.redirectBannerText, { color: palette.text }]}>
                      UPI link launched for {selectedPlatform.label}. After paying in the app, tap
                      &ldquo;Confirm Payment &amp; Get Invoice&rdquo; below so it updates both apps &amp; ledger.
                    </Text>
                  </View>
                ) : null}

                <View style={{ gap: 4 }}>
                  <Text style={[styles.fieldLabel, { color: palette.textMuted }]}>
                    UTR / UPI Transaction Reference (Optional)
                  </Text>
                  <TextInput
                    value={txRef}
                    onChangeText={setTxRef}
                    placeholder="e.g. 434018294412 (auto-generated if blank)"
                    placeholderTextColor={palette.textMuted}
                    style={[
                      styles.textBox,
                      {
                        backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF',
                        borderColor: palette.borderSubtle,
                        color: palette.text,
                      },
                    ]}
                  />
                </View>
              </View>
            ) : (
              <View style={styles.cashInfoBox}>
                <Ionicons name="wallet-outline" size={18} color="#1E824C" />
                <Text style={[styles.cashInfoText, { color: palette.text }]}>
                  {isOwner
                    ? 'Confirm physical cash received from customer. Balance updates immediately and issues receipt.'
                    : 'Submit your cash payment entry. It appears immediately in both Customer & Workshop Ledgers and becomes Verified once the workshop confirms receipt.'}
                </Text>
              </View>
            )}

            <View style={{ gap: 4 }}>
              <Text style={[styles.fieldLabel, { color: palette.textMuted }]}>Notes (Optional)</Text>
              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder="e.g. Advance installment / Second stage payment"
                placeholderTextColor={palette.textMuted}
                style={[
                  styles.textBox,
                  {
                    backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF',
                    borderColor: palette.borderSubtle,
                    color: palette.text,
                  },
                ]}
              />
            </View>

            {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

            <Pressable
              disabled={submitting || !amountValid}
              onPress={handleConfirmPayment}
              style={({ pressed }) => [
                styles.confirmPayBtn,
                (!amountValid || submitting) && { opacity: 0.45 },
                pressed && { opacity: 0.88 },
              ]}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="receipt-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.confirmPayText}>
                    {paymentMode === 'CASH'
                      ? isOwner
                        ? 'Confirm Cash & Issue Receipt'
                        : 'Submit Cash Entry & Get Slip'
                      : isOwner
                        ? `Record ${selectedPlatform.label} & Issue Receipt`
                        : 'Confirm Payment & Get Invoice'}
                  </Text>
                </>
              )}
            </Pressable>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/**
 * Payment Platform-style Ledger View shared across Customer App & Workshop Owner App.
 */
export function PaymentLedgerPanel({
  ledger,
  loading,
  isOwner = false,
  onOpenReceipt,
  onVerifyPayment,
}) {
  const { isDark, palette } = useAppTheme();
  const [filterKey, setFilterKey] = useState('ALL');
  const [verifyingId, setVerifyingId] = useState(null);

  const items = ledger?.items || [];
  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (filterKey === 'ALL') return true;
      if (filterKey === 'ONLINE') return item.paymentMode === 'ONLINE';
      if (filterKey === 'CASH') return item.paymentMode === 'CASH';
      if (filterKey === 'PENDING') return item.status === 'PENDING_VERIFICATION';
      return item.paymentPlatform === filterKey;
    });
  }, [items, filterKey]);

  const filterChips = [
    { key: 'ALL', label: 'All' },
    { key: 'ONLINE', label: 'Online UPI' },
    { key: 'CASH', label: 'Cash' },
    { key: 'PHONEPE', label: 'PhonePe' },
    { key: 'GOOGLE_PAY', label: 'Google Pay' },
    { key: 'PAYTM', label: 'Paytm' },
    { key: 'BHIM', label: 'BHIM' },
    ...(ledger?.pendingCount > 0 ? [{ key: 'PENDING', label: `Pending (${ledger.pendingCount})` }] : []),
  ];

  const handleVerify = async (paymentId, approved) => {
    if (!onVerifyPayment) return;
    setVerifyingId(paymentId);
    try {
      await onVerifyPayment(paymentId, approved);
    } finally {
      setVerifyingId(null);
    }
  };

  return (
    <View style={{ gap: 12 }}>
      <View style={styles.ledgerSummaryGrid}>
        <View style={[styles.summaryCard, styles.summaryCardDark]}>
          <Text style={styles.summaryEyebrowDark}>
            {isOwner ? 'Total Collected' : 'Total Paid'}
          </Text>
          <Text style={styles.summaryBigDark}>{formatRupees(ledger?.totalConfirmedAmount || 0)}</Text>
          <Text style={styles.summarySubDark}>{items.filter((i) => i.status === 'CONFIRMED').length} verified entries</Text>
        </View>

        <View
          style={[
            styles.summaryCard,
            { backgroundColor: isDark ? palette.surface : '#FFFFFF', borderColor: palette.borderSubtle },
          ]}
        >
          <Text style={[styles.summaryEyebrow, { color: COLORS.bronze }]}>Online UPI</Text>
          <Text style={[styles.summaryBig, { color: palette.text }]}>
            {formatRupees(ledger?.totalOnlineAmount || 0)}
          </Text>
          <Text style={[styles.summarySub, { color: palette.textMuted }]}>PhonePe • GPay • Paytm</Text>
        </View>

        <View
          style={[
            styles.summaryCard,
            { backgroundColor: isDark ? palette.surface : '#FFFFFF', borderColor: palette.borderSubtle },
          ]}
        >
          <Text style={[styles.summaryEyebrow, { color: '#1E824C' }]}>Cash Counter</Text>
          <Text style={[styles.summaryBig, { color: palette.text }]}>
            {formatRupees(ledger?.totalCashAmount || 0)}
          </Text>
          <Text style={[styles.summarySub, { color: palette.textMuted }]}>
            {ledger?.pendingCount > 0
              ? `${ledger.pendingCount} pending (${formatRupees(ledger.pendingCashAmount)})`
              : 'All cash settled'}
          </Text>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {filterChips.map((chip) => {
          const active = filterKey === chip.key;
          return (
            <Pressable
              key={chip.key}
              onPress={() => setFilterKey(chip.key)}
              style={[
                styles.ledgerFilterPill,
                isDark && { backgroundColor: palette.surfaceGlass, borderColor: palette.cardBorder },
                active && styles.ledgerFilterPillActive,
              ]}
            >
              <Text
                style={[
                  styles.ledgerFilterText,
                  isDark && { color: palette.textMuted },
                  active && { color: '#FFFFFF' },
                ]}
              >
                {chip.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {loading ? <ActivityIndicator color={COLORS.bronze} /> : null}

      {!loading && filtered.length === 0 ? (
        <View
          style={[
            styles.emptyLedger,
            { backgroundColor: isDark ? palette.surfaceGlass : '#FFFFFF', borderColor: palette.borderSubtle },
          ]}
        >
          <Ionicons name="wallet-outline" size={26} color={palette.textMuted} />
          <Text style={[styles.emptyLedgerText, { color: palette.textMuted }]}>
            No payment ledger entries match this filter yet.
          </Text>
        </View>
      ) : null}

      <View style={{ gap: 10 }}>
        {filtered.map((item) => {
          const meta = getPlatformMeta(item.paymentPlatform, item.paymentMode);
          const isConfirmed = item.status === 'CONFIRMED';
          const isPending = item.status === 'PENDING_VERIFICATION';
          const isRejected = item.status === 'REJECTED';

          return (
            <Pressable
              key={item.id}
              onPress={() => onOpenReceipt?.(item)}
              style={({ pressed }) => [
                styles.ledgerRowCard,
                {
                  backgroundColor: isDark ? palette.surfaceGlass : '#FFFFFF',
                  borderColor: isPending ? COLORS.warning : palette.borderSubtle,
                },
                pressed && { opacity: 0.9 },
              ]}
            >
              <View style={[styles.ledgerIconCircle, { backgroundColor: meta.color }]}>
                <Text style={styles.ledgerIconText}>{meta.short}</Text>
              </View>

              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <View style={styles.ledgerTopLine}>
                  <Text style={[styles.ledgerTitle, { color: palette.text }]} numberOfLines={1}>
                    {isOwner ? `${item.customerName} • ${meta.label}` : `${meta.label} • ${item.orderNumber}`}
                  </Text>
                  <Text
                    style={[
                      styles.ledgerAmount,
                      {
                        color: isRejected ? COLORS.danger : isConfirmed ? '#1E824C' : COLORS.bronze,
                      },
                    ]}
                  >
                    + {formatRupees(item.amount)}
                  </Text>
                </View>

                <Text style={[styles.ledgerSub, { color: palette.textMuted }]} numberOfLines={1}>
                  {item.orderNumber}
                  {item.orderTitle ? ` • ${item.orderTitle}` : ''}
                </Text>

                <View style={styles.ledgerBottomLine}>
                  <Text style={[styles.ledgerRef, { color: palette.textSubtle }]} numberOfLines={1}>
                    {item.receiptNumber} • {item.transactionReference || 'REF'} •{' '}
                    {formatReceiptDateTime(item.paidAt)}
                  </Text>
                  <Text style={[styles.ledgerBalText, { color: palette.textMuted }]}>
                    Bal: {formatRupees(item.orderBalanceAfter)}
                  </Text>
                </View>

                <View style={styles.ledgerActionRow}>
                  <View
                    style={[
                      styles.statusTag,
                      isConfirmed
                        ? { backgroundColor: 'rgba(34,197,94,0.14)' }
                        : isPending
                          ? { backgroundColor: 'rgba(245,158,11,0.16)' }
                          : { backgroundColor: 'rgba(239,68,68,0.14)' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusTagText,
                        { color: isConfirmed ? '#15803D' : isPending ? '#B45309' : '#B91C1C' },
                      ]}
                    >
                      {isConfirmed ? 'Confirmed' : isPending ? 'Pending Verification' : 'Rejected'}
                    </Text>
                  </View>

                  <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                    {isOwner && isPending ? (
                      <>
                        <Pressable
                          disabled={verifyingId === item.id}
                          onPress={(e) => {
                            e.stopPropagation?.();
                            handleVerify(item.id, true);
                          }}
                          style={styles.approveMiniBtn}
                        >
                          <Text style={styles.miniBtnTextWhite}>
                            {verifyingId === item.id ? '...' : 'Approve Cash'}
                          </Text>
                        </Pressable>
                        <Pressable
                          disabled={verifyingId === item.id}
                          onPress={(e) => {
                            e.stopPropagation?.();
                            handleVerify(item.id, false);
                          }}
                          style={styles.rejectMiniBtn}
                        >
                          <Text style={styles.rejectMiniBtnText}>Reject</Text>
                        </Pressable>
                      </>
                    ) : null}
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation?.();
                        onOpenReceipt?.(item);
                      }}
                      style={[
                        styles.invoiceMiniBtn,
                        isDark && { backgroundColor: 'rgba(255,255,255,0.12)' },
                      ]}
                    >
                      <Ionicons name="receipt-outline" size={12} color={palette.text} />
                      <Text style={[styles.invoiceMiniText, { color: palette.text }]}>Invoice</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(12,14,18,0.62)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  receiptOuter: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '92%',
  },
  paperCard: {
    backgroundColor: '#F5F2EA',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#D6CFC0',
    paddingHorizontal: 22,
    paddingVertical: 22,
    gap: 6,
    ...SHADOWS.floating,
  },
  paperTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  paperTagRed: {
    color: '#D13B2F',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 1.1,
  },
  paperNo: {
    color: '#191B1E',
    fontSize: 14,
    fontWeight: '800',
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
  },
  paperBrand: {
    color: '#D13B2F',
    fontSize: 27,
    fontWeight: '900',
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 6,
    fontFamily: Platform.OS === 'web' ? 'Georgia, serif' : undefined,
  },
  paperMotto: {
    color: '#3F4247',
    fontSize: 11,
    textAlign: 'center',
    marginBottom: 8,
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
  },
  dashedLine: {
    borderBottomWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#3A3A3A',
    marginVertical: 6,
  },
  paperMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  paperDate: {
    color: '#22252A',
    fontSize: 11.5,
    fontWeight: '700',
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
  },
  paperStatusPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  paperStatusOk: { backgroundColor: '#DCFCE7' },
  paperStatusPending: { backgroundColor: '#FEF3C7' },
  paperStatusRejected: { backgroundColor: '#FEE2E2' },
  paperStatusText: {
    color: '#181A1D',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  leaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  leaderLeft: {
    color: '#1F2227',
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1,
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
  },
  leaderDots: {
    flex: 1,
    color: '#948E82',
    fontSize: 11,
    letterSpacing: 1.5,
    overflow: 'hidden',
  },
  leaderRight: {
    color: '#141619',
    fontSize: 12,
    fontWeight: '800',
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
  },
  paperTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  paperTotalLabel: {
    color: '#141619',
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 0.6,
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
  },
  paperTotalValue: {
    color: '#141619',
    fontSize: 20,
    fontWeight: '900',
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
  },
  barcodeBox: {
    marginTop: 8,
    paddingHorizontal: 14,
    alignItems: 'center',
    gap: 3,
  },
  barcodeCaption: {
    color: '#3F4247',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
  },
  thankYouText: {
    color: '#D13B2F',
    fontSize: 25,
    fontWeight: '900',
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 8,
    fontFamily: Platform.OS === 'web' ? 'Georgia, serif' : undefined,
  },
  paperBottomMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  paperBottomText: {
    color: '#3A3A3A',
    fontSize: 10.5,
    fontWeight: '700',
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
  },
  receiptActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  receiptActionBtnPrimary: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: 999,
    backgroundColor: COLORS.obsidian,
  },
  receiptActionBtnSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 44,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
  },
  receiptCloseBtn: {
    paddingHorizontal: 16,
    height: 44,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  receiptActionBtnTextWhite: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  receiptActionBtnTextDark: {
    color: COLORS.obsidian,
    fontSize: 13,
    fontWeight: '800',
  },
  checkoutCard: {
    width: '100%',
    maxWidth: 500,
    maxHeight: '90%',
    borderRadius: 26,
    borderWidth: 1,
    padding: 20,
    ...SHADOWS.floating,
  },
  checkoutHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkoutEyebrow: {
    color: COLORS.bronze,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  checkoutTitle: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  closeCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(128,128,128,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dueBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.obsidian,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  dueLabel: {
    color: 'rgba(255,255,255,0.70)',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  dueValue: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
    marginTop: 2,
  },
  dueSub: {
    color: COLORS.gold,
    fontSize: 12,
    fontWeight: '700',
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  amountInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 50,
    gap: 8,
  },
  rupeePrefix: {
    fontSize: 20,
    fontWeight: '800',
  },
  amountInput: {
    flex: 1,
    fontSize: 20,
    fontWeight: '800',
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(22,24,28,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(22,24,28,0.1)',
  },
  presetText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  modeGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  modeOption: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1,
    padding: 12,
    gap: 3,
  },
  modeTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginTop: 2,
  },
  modeSub: {
    fontSize: 11,
    fontWeight: '600',
  },
  platformGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  platformCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 14,
  },
  platformDot: {
    minWidth: 32,
    height: 24,
    paddingHorizontal: 6,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  platformDotText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
  },
  platformLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  upiBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  upiHint: { fontSize: 10.5, fontWeight: '700' },
  upiValue: { fontSize: 13.5, fontWeight: '800', marginTop: 1 },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.obsidian,
  },
  copyBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  upiLaunchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    borderRadius: 999,
    ...SHADOWS.card,
  },
  upiLaunchText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  redirectBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(201,122,50,0.12)',
  },
  redirectBannerText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600',
  },
  cashInfoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(30,130,76,0.10)',
  },
  cashInfoText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '600',
  },
  textBox: {
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 12.5,
    fontWeight: '700',
  },
  confirmPayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: 999,
    backgroundColor: COLORS.obsidian,
  },
  confirmPayText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  ledgerSummaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  summaryCard: {
    flex: 1,
    minWidth: 150,
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    gap: 4,
    ...SHADOWS.card,
  },
  summaryCardDark: {
    backgroundColor: COLORS.obsidian,
    borderColor: COLORS.obsidian,
  },
  summaryEyebrowDark: {
    color: COLORS.gold,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  summaryBigDark: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
  },
  summarySubDark: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 11,
  },
  summaryEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  summaryBig: {
    fontSize: 20,
    fontWeight: '900',
  },
  summarySub: {
    fontSize: 11,
    fontWeight: '600',
  },
  ledgerFilterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderWidth: 1,
    borderColor: 'rgba(22,24,28,0.08)',
  },
  ledgerFilterPillActive: {
    backgroundColor: COLORS.obsidian,
    borderColor: COLORS.obsidian,
  },
  ledgerFilterText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700',
  },
  emptyLedger: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyLedgerText: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  ledgerRowCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    ...SHADOWS.card,
  },
  ledgerIconCircle: {
    minWidth: 42,
    height: 42,
    borderRadius: 14,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ledgerIconText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },
  ledgerTopLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  ledgerTitle: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '800',
  },
  ledgerAmount: {
    fontSize: 15,
    fontWeight: '900',
  },
  ledgerSub: {
    fontSize: 12,
    fontWeight: '600',
  },
  ledgerBottomLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
    flexWrap: 'wrap',
  },
  ledgerRef: {
    fontSize: 11,
    fontWeight: '600',
  },
  ledgerBalText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  ledgerActionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    gap: 8,
    flexWrap: 'wrap',
  },
  statusTag: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusTagText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  approveMiniBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#1E824C',
  },
  miniBtnTextWhite: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  rejectMiniBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(239,68,68,0.14)',
  },
  rejectMiniBtnText: {
    color: '#B91C1C',
    fontSize: 11,
    fontWeight: '800',
  },
  invoiceMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(22,24,28,0.08)',
  },
  invoiceMiniText: {
    fontSize: 11,
    fontWeight: '800',
  },
});
