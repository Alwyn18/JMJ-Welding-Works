import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { api, extractError } from '../../src/api/client';
import { ReferenceImagePicker } from '../../src/components/ReferenceImagePicker';
import { AppInput, Card, GlassDropdown, Screen, SplitPillButton } from '../../src/components/UI';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { COLORS, RADIUS, SPACING } from '../../src/theme/theme';

export default function NewEnquiryScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const { t } = useLanguage();
  const { isAuthenticated } = useAuth();

  const [title, setTitle] = useState(params.title ? String(params.title) : '');
  const [materialCode, setMaterialCode] = useState(params.materialCode ? String(params.materialCode) : 'MS');
  const [lengthVal, setLengthVal] = useState(params.length ? String(params.length) : '');
  const [width, setWidth] = useState(params.width ? String(params.width) : '');
  const [height, setHeight] = useState(params.height ? String(params.height) : '');
  const [thickness, setThickness] = useState(params.thickness ? String(params.thickness) : '');
  const [unit, setUnit] = useState('ft');
  const [quantity, setQuantity] = useState(params.quantity ? String(params.quantity) : '1');
  const [finishing, setFinishing] = useState(params.finishing ? String(params.finishing) : 'Powder Coating');
  const [refImage, setRefImage] = useState({
    fileUrl: params.refImageUrl ? String(params.refImageUrl) : '',
    publicId: params.refPublicId ? String(params.refPublicId) : '',
  });
  const [siteAddressText, setSiteAddressText] = useState('');
  const [siteMeasurementRequired, setSiteMeasurementRequired] = useState(true);
  const [installationRequired, setInstallationRequired] = useState(true);
  const [customerNotes, setCustomerNotes] = useState(params.notes ? String(params.notes) : '');
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/api/addresses')
      .then((res) => {
        const list = res.data.data || [];
        setAddresses(list);
        const def = list.find((a) => a.defaultAddress) || list[0];
        if (def) setSelectedAddressId(def.id);
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async () => {
    setError('');
    if (!title.trim()) {
      setError('Please enter a title for your requirement');
      return;
    }
    setLoading(true);
    try {
      const payload = {
        productId: params.productId ? Number(params.productId) : null,
        referenceDesignId: params.referenceDesignId ? Number(params.referenceDesignId) : null,
        categoryId: params.categoryId ? Number(params.categoryId) : null,
        materialCode: materialCode || null,
        title: title.trim(),
        dimensions: {
          length: lengthVal.trim() || undefined,
          width: width.trim() || undefined,
          height: height.trim() || undefined,
          thickness: thickness.trim() || undefined,
          unit,
        },
        quantity: Math.max(1, parseInt(quantity || '1', 10) || 1),
        finishingPreference: finishing.trim() || null,
        siteAddressId: selectedAddressId,
        siteAddressText: siteAddressText.trim() || null,
        siteMeasurementRequired,
        installationRequired,
        customerNotes: customerNotes.trim() || null,
        attachments: refImage.fileUrl
          ? [{ fileUrl: refImage.fileUrl, publicId: refImage.publicId || null, fileType: 'IMAGE' }]
          : [],
      };
      const res = await api.post('/api/enquiries', payload);
      router.replace(`/enquiry/${res.data.data.id}`);
    } catch (err) {
      setError(extractError(err, 'Failed to submit enquiry'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen ambientGlow maxWidth={760}>
      <Card variant="glass" style={{ gap: SPACING.md }}>
        <Text style={styles.heading}>{t('newEnquiryTitle')}</Text>
        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <AppInput
          label="Project / Item Title"
          value={title}
          onChangeText={setTitle}
          placeholder="e.g. 14ft MS Sliding Main Gate"
        />

        <GlassDropdown
          icon="shield-outline"
          label="Preferred Material"
          value={materialCode}
          options={[
            { label: 'Mild Steel (MS)', value: 'MS', icon: 'shield-outline', subtitle: 'Heavy-duty & cost effective' },
            { label: 'Stainless Steel (SS 202)', value: 'SS_202', icon: 'layers-outline', subtitle: 'Bright interior steel finish' },
            { label: 'Stainless Steel (SS 304)', value: 'SS_304', icon: 'sparkles-outline', subtitle: 'Architectural shine & rust resistant' },
            { label: 'Marine Grade (SS 316)', value: 'SS_316', icon: 'water-outline', subtitle: 'Maximum weather protection' },
          ]}
          onChange={setMaterialCode}
        />

        <View style={styles.row}>
          <AppInput label="Length" value={lengthVal} onChangeText={setLengthVal} placeholder="12" style={{ flex: 1, minWidth: 0 }} />
          <AppInput label="Width" value={width} onChangeText={setWidth} placeholder="6" style={{ flex: 1, minWidth: 0 }} />
          <AppInput label="Height" value={height} onChangeText={setHeight} placeholder="6" style={{ flex: 1, minWidth: 0 }} />
        </View>

        <View style={styles.row}>
          <AppInput label="Gauge (mm)" value={thickness} onChangeText={setThickness} placeholder="2.0" style={{ flex: 1, minWidth: 0 }} />
          <GlassDropdown
            label="Unit"
            value={unit}
            options={[
              { label: 'Feet (ft)', value: 'ft', icon: 'resize-outline' },
              { label: 'Inches (in)', value: 'in', icon: 'resize-outline' },
              { label: 'Meters (m)', value: 'm', icon: 'resize-outline' },
            ]}
            onChange={setUnit}
            style={{ flex: 1.2, minWidth: 0 }}
          />
        </View>

        <ReferenceImagePicker
          imageUrl={refImage.fileUrl}
          publicId={refImage.publicId}
          authenticated={isAuthenticated}
          onUploaded={(info) => setRefImage({ fileUrl: info.fileUrl, publicId: info.publicId })}
          onClear={() => setRefImage({ fileUrl: '', publicId: '' })}
          onRequireLogin={() => router.push('/login')}
        />

        <View style={styles.row}>
          <AppInput label="Quantity" value={quantity} onChangeText={setQuantity} keyboardType="number-pad" style={{ flex: 1 }} />
          <AppInput label="Finishing" value={finishing} onChangeText={setFinishing} placeholder="Powder Coating" style={{ flex: 2 }} />
        </View>

        {addresses.length > 0 ? (
          <GlassDropdown
            icon="location-outline"
            label="Saved Site Address"
            value={selectedAddressId}
            options={addresses.map((a) => ({
              label: `${a.label}: ${a.city}`,
              subtitle: a.addressLine1,
              value: a.id,
              icon: 'location-outline',
            }))}
            onChange={setSelectedAddressId}
          />
        ) : null}

        <AppInput
          label="Site Address / Location Notes"
          value={siteAddressText}
          onChangeText={setSiteAddressText}
          placeholder="Santhepete, Sira (optional if saved address selected)"
        />

        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Request Site Measurement Visit</Text>
          <Switch value={siteMeasurementRequired} onValueChange={setSiteMeasurementRequired} thumbColor={COLORS.obsidian} />
        </View>

        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Include Installation</Text>
          <Switch value={installationRequired} onValueChange={setInstallationRequired} thumbColor={COLORS.obsidian} />
        </View>

        <AppInput
          label="Custom Notes / Design Instructions"
          value={customerNotes}
          onChangeText={setCustomerNotes}
          multiline
          placeholder="Any grill spacing, lock type, color preference..."
        />

        <View style={{ alignItems: 'flex-end' }}>
          <SplitPillButton title={t('submitEnquiry')} onPress={handleSubmit} loading={loading} />
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-end',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  switchLabel: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '600',
  },
  errorText: {
    color: COLORS.danger,
    backgroundColor: COLORS.dangerBg,
    padding: 12,
    borderRadius: RADIUS.md,
    fontSize: 13,
    fontWeight: '600',
  },
});
