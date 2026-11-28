import React from 'react';
import {ActivityIndicator, Modal, View, Pressable, StyleSheet} from 'react-native';
import {BlurView} from 'expo-blur';
import Svg, {Path} from 'react-native-svg';
import {colors} from '../../../styles/colors';
import {radius} from '../../../styles/radius';
import {shadows} from '../../../styles/shadows';
import Typography from '../Typography';

interface DeleteConfirmationModalProps {
  visible: boolean;
  title: string;
  message: React.ReactNode;
  onCancel: () => void;
  onConfirm: () => void;
  cancelLabel: string;
  confirmLabel: string;
  loading?: boolean;
  loadingLabel?: string;
  error?: string | null;
}

// Centered delete confirmation modal — see docs/design.md §2.12.
export default function DeleteConfirmationModal({
  visible,
  title,
  message,
  onCancel,
  onConfirm,
  cancelLabel,
  confirmLabel,
  loading = false,
  loadingLabel,
  error,
}: DeleteConfirmationModalProps) {
  const handleRequestClose = () => {
    if (!loading) {
      onCancel();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleRequestClose}>
      <Pressable
        style={styles.backdrop}
        onPress={handleRequestClose}
        disabled={loading}>
        <BlurView intensity={12} tint="dark" style={StyleSheet.absoluteFill} />
      </Pressable>
      <View style={styles.centerWrap} pointerEvents="box-none">
        <View style={[styles.modal, shadows.deleteModal]}>
          <View style={styles.iconCircle}>
            <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
              <Path
                d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m2 0-.8 12.1a2 2 0 0 1-2 1.9H9.8a2 2 0 0 1-2-1.9L7 7"
                stroke={colors.destructive}
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Path
                d="M10 11v6M14 11v6"
                stroke={colors.destructive}
                strokeWidth={1.5}
                strokeLinecap="round"
              />
            </Svg>
          </View>
          <Typography
            variant="subtitle"
            family="amiri"
            weight="bold"
            align="center"
            style={styles.title}>
            {title}
          </Typography>
          <Typography color="muted" align="center" variant="caption">
            {message}
          </Typography>
          {loading && loadingLabel ? (
            <Typography
              color="muted"
              align="center"
              variant="caption"
              style={styles.status}>
              {loadingLabel}
            </Typography>
          ) : null}
          {error ? (
            <Typography
              color="destructive"
              align="center"
              variant="caption"
              style={styles.status}>
              {error}
            </Typography>
          ) : null}
          <View style={styles.actions}>
            <Pressable
              style={[
                styles.button,
                styles.cancelButton,
                loading && styles.buttonDisabled,
              ]}
              onPress={handleRequestClose}
              disabled={loading}>
              <Typography color="muted" weight="semibold" variant="label">
                {cancelLabel}
              </Typography>
            </Pressable>
            <Pressable
              style={[
                styles.button,
                styles.confirmButton,
                loading && styles.buttonDisabled,
              ]}
              onPress={onConfirm}
              disabled={loading}>
              {loading ? (
                <ActivityIndicator size="small" color={colors.destructive} />
              ) : (
                <Typography color="destructive" weight="semibold" variant="label">
                  {confirmLabel}
                </Typography>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(8,14,24,0.78)',
  },
  centerWrap: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modal: {
    width: 300,
    borderRadius: radius.xl,
    padding: 24,
    backgroundColor: colors.elevatedCard,
    borderWidth: 1,
    borderColor: 'rgba(196,154,60,0.2)',
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    backgroundColor: 'rgba(212,24,61,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(212,24,61,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 16,
  },
  title: {
    marginBottom: 8,
  },
  message: {
    fontSize: 13,
    lineHeight: 13 * 1.7,
  },
  status: {
    marginTop: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  button: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  cancelButton: {
    backgroundColor: colors.mutedTintSubtle,
    borderWidth: 1,
    borderColor: colors.mutedBorderMedium,
  },
  confirmButton: {
    backgroundColor: 'rgba(212,24,61,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(212,24,61,0.25)',
  },
});
