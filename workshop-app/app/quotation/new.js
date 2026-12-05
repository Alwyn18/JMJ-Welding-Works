import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { api, extractError } from '../../src/api/client';
import {
  AppButton,
  AppInput,
  Card,
  EmptyState,
  GlassDropdown,
  Screen,
  SectionHeader,
  SplitPillButton,
} from '../../src/components/UI';
import { useAuth } from '../../src/context/AuthContext';
import { COLORS, SPACING } from '../../src/theme/theme';

export default function NewQuotationScreen() {
  const { enquiryId, title } = useLocalSearchParams();
  const router = useRouter();
  const { isOwner } = useAuth();

  const [pricingBasis, setPricingBasis] = useState('LUMP_SUM');
  const [discountAmount, setDiscountAmount] = useState('0');
  const [terms, setTerms] = useState('50% advance before fabrication; balance on delivery.');
  const [items, setItems] = useState([
    { itemType: 'MATERIAL', description: title ? `${title} — MS/SS Steel` : 'Structural Steel', quantity: '1', unit: 'JOB', unitRate: '25000' },
    { itemType: 'LABOUR', description: 'Welding, Grinding & Installation', quantity: '1', unit: 'JOB', unitRate: '8000' },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOwner) {
    return (
      <Screen ambientGlow>
        <EmptyState message="Owner permissions required to prepare or view quotations." />
      </Screen>
    );
  }

  const updateItem = (idx, key, val) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, [key]: val } : it)));
  };

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      { itemType: 'FINISHING', description: 'Primer & Coating', quantity: '1', unit: 'JOB', unitRate: '2500' },
    ]);
  };

  const handleSubmit = async (sendImmediately) => {
    setError('');
    if (!enquiryId) {
      setError('Missing enquiry ID');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        enquiryId: Number(enquiryId),
        pricingBasis,
        discountAmount: parseFloat(discountAmount || '0') || 0,
        taxAmount: 0,
        termsAndConditions: terms.trim(),
        sendImmediately,
        items: items.map((it, idx) => ({
          itemType: it.itemType,
          description: it.description.trim() || 'Fabrication Item',
          quantity: parseFloat(it.quantity || '1') || 1,
          unit: it.unit || 'JOB',
          unitRate: parseFloat(it.unitRate || '0') || 0,
          displayOrder: idx,
        })),
      };
      const res = await api.post('/api/quotations', payload);
      router.replace(`/quotation/${res.data.data.id}`);
    } catch (err) {
      setError(extractError(err, 'Failed to create quotation'));
    } finally {
      setSubmitting(false);
    }
  };

  const subtotal = items.reduce(
    (sum, it) => sum + (parseFloat(it.quantity || '0') || 0) * (parseFloat(it.unitRate || '0') || 0),
    0
  );
  const netTotal = Math.max(0, subtotal - (parseFloat(discountAmount || '0') || 0));

  return (
    <Screen ambientGlow maxWidth={820}>
      <Card variant="obsidian" wave style={{ gap: 6 }}>
        <Text style={styles.kicker}>Owner Quotation Builder</Text>
        <Text style={styles.headline}>{title || `Enquiry #${enquiryId}`}</Text>
        <Text style={styles.amount}>Estimated Total: ₹ {netTotal.toLocaleString('en-IN')}</Text>
      </Card>

      {error ? (
        <Card style={{ borderColor: COLORS.danger }}>
          <Text style={{ color: COLORS.danger }}>{error}</Text>
        </Card>
      ) : null}

      <Card variant="glass" style={{ gap: SPACING.sm }}>
        <GlassDropdown
          icon="calculator-outline"
          label="Pricing Basis"
          value={pricingBasis}
          options={[
            { label: 'Lump Sum', value: 'LUMP_SUM', icon: 'cash-outline' },
            { label: 'Per Sq.Ft', value: 'PER_SQFT', icon: 'resize-outline' },
            { label: 'Per Kg', value: 'PER_KG', icon: 'barbell-outline' },
          ]}
          onChange={setPricingBasis}
        />
        <AppInput
          label="Discount (₹)"
          value={discountAmount}
          onChangeText={setDiscountAmount}
          keyboardType="decimal-pad"
        />
        <AppInput
          label="Terms & Conditions"
          value={terms}
          onChangeText={setTerms}
          multiline
        />
      </Card>

      <SectionHeader title="Line Items" actionLabel="+ Add Row" onAction={addItem} />
      {items.map((it, idx) => (
        <Card key={idx} variant="glass" style={{ gap: 8 }}>
          <AppInput
            label={`Item ${idx + 1} Description`}
            value={it.description}
            onChangeText={(v) => updateItem(idx, 'description', v)}
          />
          <View style={styles.row}>
            <AppInput
              label="Qty"
              value={it.quantity}
              onChangeText={(v) => updateItem(idx, 'quantity', v)}
              keyboardType="decimal-pad"
              style={{ flex: 1 }}
            />
            <AppInput
              label="Unit Rate (₹)"
              value={it.unitRate}
              onChangeText={(v) => updateItem(idx, 'unitRate', v)}
              keyboardType="decimal-pad"
              style={{ flex: 2 }}
            />
          </View>
        </Card>
      ))}

      <View style={styles.footerRow}>
        <AppButton title="Save Draft" onPress={() => handleSubmit(false)} variant="secondary" style={{ flex: 1 }} />
        <SplitPillButton title="Send Quote to Customer" onPress={() => handleSubmit(true)} loading={submitting} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  kicker: {
    color: COLORS.gold,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  headline: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  amount: {
    color: COLORS.gold,
    fontSize: 22,
    fontWeight: '800',
    marginTop: 4,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
