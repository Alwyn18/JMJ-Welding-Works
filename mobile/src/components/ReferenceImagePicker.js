import { Ionicons } from '@expo/vector-icons';
import React, { useRef, useState } from 'react';
import { ActivityIndicator, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { resolveMediaUrl, uploadMediaImage } from '../api/client';
import { COLORS, RADIUS, SPACING } from '../theme/theme';

/**
 * Cross-platform reference sketch / photo uploader for custom fabrication quotes.
 */
export function ReferenceImagePicker({
  imageUrl,
  publicId,
  authenticated = false,
  onUploaded,
  onClear,
  onRequireLogin,
}) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState('');

  const handlePickWeb = () => {
    setErr('');
    if (!authenticated && onRequireLogin) {
      onRequireLogin();
      return;
    }
    if (Platform.OS === 'web' && inputRef.current) {
      inputRef.current.value = '';
      inputRef.current.click();
    }
  };

  const handleFileChange = async (event) => {
    const file = event?.target?.files?.[0];
    if (!file) return;
    setErr('');
    setUploading(true);
    try {
      const uploaded = await uploadMediaImage(file, 'enquiries');
      onUploaded?.({
        fileUrl: uploaded?.url || '',
        publicId: uploaded?.publicId || '',
        fileName: file.name,
      });
    } catch (e) {
      setErr(e?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const previewUri = resolveMediaUrl(imageUrl);

  return (
    <View style={styles.wrap}>
      {Platform.OS === 'web' ? (
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />
      ) : null}

      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Reference Design / Sketch (Optional)</Text>
          <Text style={styles.sub}>Upload a photo or drawing of your gate, grill, or space</Text>
        </View>
        {imageUrl ? (
          <Pressable onPress={onClear} style={styles.clearBtn}>
            <Ionicons name="trash-outline" size={14} color={COLORS.danger} />
            <Text style={styles.clearText}>Remove</Text>
          </Pressable>
        ) : null}
      </View>

      {previewUri ? (
        <View style={styles.previewCard}>
          <Image source={{ uri: previewUri }} style={styles.previewImg} resizeMode="cover" />
          <View style={styles.previewBadge}>
            <Ionicons name="checkmark-circle" size={14} color="#FFFFFF" />
            <Text style={styles.previewBadgeText}>Attached ({publicId ? 'Cloud/Server' : 'Uploaded'})</Text>
          </View>
        </View>
      ) : (
        <Pressable
          onPress={handlePickWeb}
          disabled={uploading}
          style={({ pressed }) => [styles.uploadBox, pressed && { opacity: 0.85 }]}
        >
          {uploading ? (
            <ActivityIndicator size="small" color={COLORS.bronze} />
          ) : (
            <Ionicons name="cloud-upload-outline" size={20} color={COLORS.bronze} />
          )}
          <Text style={styles.uploadBtnText}>
            {uploading
              ? 'Uploading photo...'
              : authenticated
              ? 'Upload Reference Photo (JPG / PNG / WebP)'
              : 'Sign in to Upload Reference Photo'}
          </Text>
        </Pressable>
      )}

      {err ? <Text style={styles.err}>{err}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  label: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  sub: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.dangerBg,
  },
  clearText: {
    color: COLORS.danger,
    fontSize: 11,
    fontWeight: '700',
  },
  uploadBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(198,125,54,0.45)',
    backgroundColor: 'rgba(255,255,255,0.62)',
  },
  uploadBtnText: {
    color: COLORS.obsidian,
    fontSize: 12,
    fontWeight: '700',
  },
  previewCard: {
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    height: 140,
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(22,24,28,0.1)',
  },
  previewImg: {
    width: '100%',
    height: '100%',
  },
  previewBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(22,24,28,0.82)',
  },
  previewBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  err: {
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: '600',
  },
});
