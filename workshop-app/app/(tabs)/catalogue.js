import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { api, extractError, getApiBaseUrl, STORAGE_KEYS } from '../../src/api/client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AppButton,
  AppInput,
  Badge,
  Card,
  EmptyState,
  GlassDialog,
  GlassDropdown,
  PillInput,
  Screen,
} from '../../src/components/UI';
import { useAuth } from '../../src/context/AuthContext';
import { COLORS, RADIUS, SPACING } from '../../src/theme/theme';

const ALL_MATERIAL_CODES = ['MS', 'SS_202', 'SS_304', 'SS_316'];
const ALL_FINISHINGS = [
  'Primer Coating',
  'Enamel Painting',
  'Powder Coating',
  'Polished Stainless Steel',
  'Brushed Stainless Steel',
];

export default function AdminCatalogueScreen() {
  const { isOwner } = useAuth();
  const fileInputRef = useRef(null);

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Product modal state
  const [prodOpen, setProdOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [pName, setPName] = useState('');
  const [pCategoryId, setPCategoryId] = useState(null);
  const [pDesc, setPDesc] = useState('');
  const [pDimGuide, setPDimGuide] = useState('');
  const [pBlueprint, setPBlueprint] = useState('gate-modern');
  const [pModelUrl, setPModelUrl] = useState('');
  const [pVariations, setPVariations] = useState('Modern Slat, Minimal Frame');
  const [pDefaultW, setPDefaultW] = useState('12');
  const [pDefaultH, setPDefaultH] = useState('6');
  const [pThickness, setPThickness] = useState('2.0');
  const [pMaterials, setPMaterials] = useState(['MS']);
  const [pFinishings, setPFinishings] = useState(['Powder Coating', 'Enamel Painting']);
  const [pFeatured, setPFeatured] = useState(false);
  const [pVisible, setPVisible] = useState(true);
  const [uploadTargetProdId, setUploadTargetProdId] = useState(null);

  // Category modal state
  const [catOpen, setCatOpen] = useState(false);
  const [cName, setCName] = useState('');
  const [cDesc, setCDesc] = useState('');

  const loadData = useCallback(async () => {
    if (!isOwner) {
      setLoading(false);
      return;
    }
    setError('');
    try {
      const [catRes, prodRes] = await Promise.all([
        api.get('/api/categories?includeInactive=true'),
        api.get('/api/products?includeHidden=true&size=200'),
      ]);
      const catList = catRes.data.data || [];
      setCategories(catList);
      setProducts(prodRes.data.data?.items || []);
      if (!pCategoryId && catList.length > 0) {
        setPCategoryId(catList[0].id);
      }
    } catch (err) {
      setError(extractError(err, 'Failed to load catalogue management data'));
    } finally {
      setLoading(false);
    }
  }, [isOwner]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const visibleProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (filterCat && p.category?.slug !== filterCat) return false;
      if (q) {
        const hay = `${p.name} ${p.slug} ${p.category?.name || ''} ${(p.materials || []).map((m) => m.code).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, search, filterCat]);

  if (!isOwner) {
    return (
      <Screen ambientGlow>
        <Card variant="obsidian">
          <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 18 }}>Owner Access Restricted</Text>
          <Text style={{ color: '#D1D5DB', marginTop: 6 }}>
            Product catalogue management is available exclusively to the workshop owner.
          </Text>
        </Card>
      </Screen>
    );
  }

  const openCreateProduct = () => {
    setEditingId(null);
    setPName('');
    setPCategoryId(categories[0]?.id || null);
    setPDesc('');
    setPDimGuide('Custom built to order');
    setPBlueprint('gate-modern');
    setPModelUrl('');
    setPVariations('Standard Design, Architectural Slat');
    setPDefaultW('12');
    setPDefaultH('6');
    setPThickness('2.0');
    setPMaterials(['MS']);
    setPFinishings(['Powder Coating', 'Enamel Painting']);
    setPFeatured(false);
    setPVisible(true);
    setProdOpen(true);
  };

  const openEditProduct = (prod) => {
    const opts = prod.customizationOptions || {};
    setEditingId(prod.id);
    setPName(prod.name || '');
    setPCategoryId(prod.category?.id || categories[0]?.id || null);
    setPDesc(prod.description || '');
    setPDimGuide(prod.dimensionGuidance || '');
    setPBlueprint(opts.blueprint || 'gate-modern');
    setPModelUrl(opts.modelUrl || '');
    setPVariations(Array.isArray(opts.variations) ? opts.variations.join(', ') : 'Standard Design');
    setPDefaultW(String(opts.defaultW || 12));
    setPDefaultH(String(opts.defaultH || 6));
    setPThickness(String(opts.thicknessMm || 2.0));
    setPMaterials((prod.materials || []).map((m) => m.code));
    setPFinishings(prod.finishingOptions || ['Powder Coating']);
    setPFeatured(!!prod.featured);
    setPVisible(!!prod.visible);
    setProdOpen(true);
  };

  const buildPayloadFromProduct = (prod, overrides = {}) => {
    const opts = prod.customizationOptions || {};
    return {
      categoryId: prod.category?.id,
      name: prod.name,
      nameKn: prod.nameKn,
      slug: prod.slug,
      description: prod.description,
      dimensionGuidance: prod.dimensionGuidance,
      customizationOptions: opts,
      finishingOptions: prod.finishingOptions || [],
      featured: prod.featured,
      visible: prod.visible,
      materialCodes: (prod.materials || []).map((m) => m.code),
      ...overrides,
    };
  };

  const toggleProductVisibility = async (prod) => {
    try {
      await api.put(`/api/products/${prod.id}`, buildPayloadFromProduct(prod, { visible: !prod.visible }));
      await loadData();
    } catch (err) {
      setError(extractError(err, 'Failed to update product visibility'));
    }
  };

  const handleSaveProduct = async () => {
    if (!pName.trim() || !pCategoryId) {
      setError('Product name and category are required');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        categoryId: Number(pCategoryId),
        name: pName.trim(),
        description: pDesc.trim() || null,
        dimensionGuidance: pDimGuide.trim() || null,
        customizationOptions: {
          blueprint: pBlueprint.trim() || 'gate-modern',
          modelUrl: pModelUrl.trim() || undefined,
          defaultW: Number(pDefaultW) || 10,
          defaultH: Number(pDefaultH) || 6,
          thicknessMm: Number(pThickness) || 2.0,
          variations: pVariations
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean),
        },
        finishingOptions: pFinishings,
        featured: pFeatured,
        visible: pVisible,
        materialCodes: pMaterials.length > 0 ? pMaterials : ['MS'],
      };
      if (editingId) {
        await api.put(`/api/products/${editingId}`, payload);
      } else {
        await api.post('/api/products', payload);
      }
      setProdOpen(false);
      await loadData();
    } catch (err) {
      setError(extractError(err, 'Failed to save product'));
    } finally {
      setSaving(false);
    }
  };

  const handleCreateCategory = async () => {
    if (!cName.trim()) return;
    setSaving(true);
    try {
      await api.post('/api/categories', {
        name: cName.trim(),
        description: cDesc.trim() || null,
        displayOrder: categories.length + 1,
      });
      setCatOpen(false);
      setCName('');
      setCDesc('');
      await loadData();
    } catch (err) {
      setError(extractError(err, 'Failed to create category'));
    } finally {
      setSaving(false);
    }
  };

  const triggerPhotoUpload = (prodId) => {
    setUploadTargetProdId(prodId);
    if (Platform.OS === 'web' && fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handlePhotoFileChange = async (e) => {
    const file = e?.target?.files?.[0];
    if (!file || !uploadTargetProdId) return;
    try {
      const token = await AsyncStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
      const form = new FormData();
      form.append('file', file);
      const res = await fetch(`${getApiBaseUrl()}/api/products/${uploadTargetProdId}/images/upload?primary=true`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      });
      if (!res.ok) throw new Error('Photo upload failed');
      await loadData();
    } catch (err) {
      setError(err?.message || 'Failed to upload product photo');
    }
  };

  const toggleArr = (arr, setArr, val) => {
    setArr(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  return (
    <Screen ambientGlow>
      {Platform.OS === 'web' ? (
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          style={{ display: 'none' }}
          onChange={handlePhotoFileChange}
        />
      ) : null}

      <View style={styles.header}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.kicker}>Owner Catalogue Studio · {visibleProducts.length} / {products.length} Products</Text>
          <Text style={styles.title}>3D Product Manager</Text>
        </View>
        <View style={styles.headerActions}>
          <AppButton title="+ Category" variant="glass" onPress={() => setCatOpen(true)} />
          <AppButton title="+ Product" variant="obsidian" onPress={openCreateProduct} />
        </View>
      </View>

      <PillInput
        icon="search-outline"
        value={search}
        onChangeText={setSearch}
        placeholder="Filter catalogue items, slug, or material..."
        rightPillLabel={search ? 'Clear' : undefined}
        onRightPillPress={() => setSearch('')}
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catChipsRow}>
        <Pressable
          onPress={() => setFilterCat('')}
          style={[styles.chip, !filterCat && styles.chipActive]}
        >
          <Text style={[styles.chipText, !filterCat && styles.chipTextActive]}>All ({products.length})</Text>
        </Pressable>
        {categories.map((c) => (
          <Pressable
            key={c.id}
            onPress={() => setFilterCat(filterCat === c.slug ? '' : c.slug)}
            style={[styles.chip, filterCat === c.slug && styles.chipActive]}
          >
            <Text style={[styles.chipText, filterCat === c.slug && styles.chipTextActive]}>{c.name}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {error ? <Card style={{ borderColor: COLORS.danger }}><Text style={{ color: COLORS.danger }}>{error}</Text></Card> : null}
      {loading ? <ActivityIndicator color={COLORS.bronze} size="large" /> : null}

      {!loading && visibleProducts.length === 0 ? (
        <EmptyState message="No products match your filter." />
      ) : (
        <View style={{ gap: 10 }}>
          {visibleProducts.map((prod) => (
            <Card key={prod.id} variant="glass" style={{ gap: 8 }}>
              <View style={styles.prodRow}>
                <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                  <Text style={styles.prodTitle}>{prod.name}</Text>
                  <Text style={styles.prodSub}>
                    {prod.category?.name} • 3D: {prod.customizationOptions?.modelUrl || prod.customizationOptions?.blueprint || 'auto'}
                  </Text>
                </View>
                <Badge label={prod.visible ? 'Active' : 'Hidden'} tone={prod.visible ? 'success' : 'warning'} />
              </View>

              <View style={styles.chipWrap}>
                {(prod.materials || []).map((m) => (
                  <Badge key={m.code} label={m.code} tone="info" />
                ))}
                {prod.featured ? <Badge label="Popular" tone="warning" /> : null}
              </View>

              <View style={styles.cardActions}>
                <Pressable onPress={() => openEditProduct(prod)} style={styles.actionBtn}>
                  <Ionicons name="create-outline" size={14} color={COLORS.obsidian} />
                  <Text style={styles.actionText}>Edit Specs / 3D</Text>
                </Pressable>
                <Pressable onPress={() => triggerPhotoUpload(prod.id)} style={styles.actionBtn}>
                  <Ionicons name="image-outline" size={14} color={COLORS.obsidian} />
                  <Text style={styles.actionText}>Upload Photo</Text>
                </Pressable>
                <Pressable onPress={() => toggleProductVisibility(prod)} style={styles.actionBtn}>
                  <Ionicons name={prod.visible ? 'eye-off-outline' : 'eye-outline'} size={14} color={COLORS.obsidian} />
                  <Text style={styles.actionText}>{prod.visible ? 'Disable' : 'Enable'}</Text>
                </Pressable>
              </View>
            </Card>
          ))}
        </View>
      )}

      {/* Create/Edit Product Dialog */}
      <GlassDialog
        visible={prodOpen}
        onClose={() => setProdOpen(false)}
        title={editingId ? 'Edit Product & 3D Spec' : 'Add New Fabrication Product'}
        subtitle="Configure 3D blueprint or GLB model path, compatible materials, and finishings"
      >
        <ScrollView style={{ maxHeight: 440 }} contentContainerStyle={{ gap: 10 }}>
          <AppInput label="Product Name" value={pName} onChangeText={setPName} placeholder="e.g. Designer MS Pergola Gate" />
          <GlassDropdown
            label="Category"
            value={pCategoryId}
            options={categories.map((c) => ({ label: c.name, value: c.id, icon: 'layers-outline' }))}
            onChange={setPCategoryId}
          />
          <AppInput label="Description" value={pDesc} onChangeText={setPDesc} multiline />
          <AppInput label="Dimension Guidance" value={pDimGuide} onChangeText={setPDimGuide} />
          <AppInput label="3D Blueprint Key (procedural)" value={pBlueprint} onChangeText={setPBlueprint} placeholder="gate-modern / cnc-mandala / truss-fink" />
          <AppInput label="3D GLB / GLTF File Path (optional)" value={pModelUrl} onChangeText={setPModelUrl} placeholder="/models/custom-gate.glb" />
          <AppInput label="Design Variations (comma-separated)" value={pVariations} onChangeText={setPVariations} />

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <AppInput label="Default W (ft)" value={pDefaultW} onChangeText={setPDefaultW} style={{ flex: 1 }} />
            <AppInput label="Default H (ft)" value={pDefaultH} onChangeText={setPDefaultH} style={{ flex: 1 }} />
            <AppInput label="Gauge (mm)" value={pThickness} onChangeText={setPThickness} style={{ flex: 1 }} />
          </View>

          <Text style={styles.fieldLabel}>Supported Materials</Text>
          <View style={styles.chipWrap}>
            {ALL_MATERIAL_CODES.map((code) => {
              const active = pMaterials.includes(code);
              return (
                <Pressable
                  key={code}
                  onPress={() => toggleArr(pMaterials, setPMaterials, code)}
                  style={[styles.togglePill, active && styles.togglePillActive]}
                >
                  <Text style={[styles.toggleText, active && styles.toggleTextActive]}>{code}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.fieldLabel}>Available Finishings</Text>
          <View style={styles.chipWrap}>
            {ALL_FINISHINGS.map((fin) => {
              const active = pFinishings.includes(fin);
              return (
                <Pressable
                  key={fin}
                  onPress={() => toggleArr(pFinishings, setPFinishings, fin)}
                  style={[styles.togglePill, active && styles.togglePillActive]}
                >
                  <Text style={[styles.toggleText, active && styles.toggleTextActive]}>{fin}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.switchRow}>
            <Text style={styles.switchText}>Featured / Popular Design</Text>
            <Switch value={pFeatured} onValueChange={setPFeatured} />
          </View>
          <View style={styles.switchRow}>
            <Text style={styles.switchText}>Active in Customer App</Text>
            <Switch value={pVisible} onValueChange={setPVisible} />
          </View>
        </ScrollView>
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 10 }}>
          <AppButton title="Cancel" variant="glass" onPress={() => setProdOpen(false)} />
          <AppButton title="Save Product" variant="obsidian" loading={saving} onPress={handleSaveProduct} />
        </View>
      </GlassDialog>

      {/* Add Category Dialog */}
      <GlassDialog
        visible={catOpen}
        onClose={() => setCatOpen(false)}
        title="Add New Product Category"
        subtitle="New categories immediately appear across the Customer 3D Catalogue"
      >
        <AppInput label="Category Name" value={cName} onChangeText={setCName} placeholder="e.g. Pergolas & Spiral Staircases" />
        <AppInput label="Description" value={cDesc} onChangeText={setCDesc} multiline />
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 10 }}>
          <AppButton title="Cancel" variant="glass" onPress={() => setCatOpen(false)} />
          <AppButton title="Create Category" variant="obsidian" loading={saving} onPress={handleCreateCategory} />
        </View>
      </GlassDialog>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: 10,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  kicker: {
    color: COLORS.bronze,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  title: {
    color: COLORS.text,
    fontSize: 26,
    fontWeight: '800',
  },
  catChipsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderWidth: 1,
    borderColor: 'rgba(22,24,28,0.08)',
  },
  chipActive: {
    backgroundColor: COLORS.obsidian,
    borderColor: COLORS.obsidian,
  },
  chipText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  prodRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  prodTitle: {
    color: COLORS.obsidian,
    fontSize: 15,
    fontWeight: '800',
  },
  prodSub: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  cardActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 2,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(22,24,28,0.06)',
  },
  actionText: {
    color: COLORS.obsidian,
    fontSize: 11,
    fontWeight: '700',
  },
  fieldLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  togglePill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(22,24,28,0.06)',
  },
  togglePillActive: {
    backgroundColor: COLORS.obsidian,
  },
  toggleText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '700',
  },
  toggleTextActive: {
    color: '#FFFFFF',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  switchText: {
    color: COLORS.obsidian,
    fontSize: 13,
    fontWeight: '600',
  },
});
