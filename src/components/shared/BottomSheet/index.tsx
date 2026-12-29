import React, {useEffect, useState} from 'react';
import {
  Keyboard,
  Modal,
  Platform,
  Pressable,
  View,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {BlurView} from 'expo-blur';
import {colors} from '../../../styles/colors';
import {radius} from '../../../styles/radius';
import Typography from '../Typography';

interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  /**
   * Keep the sheet above the on-screen keyboard (for sheets with text
   * fields). Android already resizes the modal's window for the keyboard
   * (checked on the emulator), so only iOS needs the sheet lifted.
   */
  avoidKeyboard?: boolean;
}

function useIosKeyboardHeight(enabled: boolean): number {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    if (!enabled || Platform.OS !== 'ios') {
      setHeight(0);
      return;
    }
    const show = Keyboard.addListener('keyboardWillShow', e =>
      setHeight(e.endCoordinates.height),
    );
    const hide = Keyboard.addListener('keyboardWillHide', () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, [enabled]);
  return height;
}

// Generic bottom sheet primitive — see docs/design.md §2.11.
//
// Uses Modal's own native slide transition rather than a reanimated
// shared-value transform: Reanimated's UI-thread-driven animations don't
// reliably attach to views mounted inside RN's Modal (a separate native
// surface), which left the sheet parked off-screen at its initial value.
export default function BottomSheet({
  visible,
  onClose,
  title,
  children,
  avoidKeyboard = false,
}: BottomSheetProps) {
  const keyboardHeight = useIosKeyboardHeight(avoidKeyboard && visible);
  const {height: windowHeight} = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // Lifted above the keyboard, a tall sheet must still fit below the status bar.
  const liftedStyle = keyboardHeight > 0 && {
    bottom: keyboardHeight,
    maxHeight: Math.min(
      windowHeight * 0.72,
      windowHeight - keyboardHeight - insets.top - 8,
    ),
  };
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose}>
        <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill}>
          <View style={styles.backdropTint} />
        </BlurView>
      </Pressable>
      <View style={[styles.sheet, liftedStyle]}>
        <View style={styles.handle} />
        {title ? (
          <Typography family="amiriBold" style={styles.title} align="center">
            {title}
          </Typography>
        ) : null}
        {children}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdropTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.modalBackdropLight,
  },
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    maxHeight: '72%',
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.xl2,
    borderTopRightRadius: radius.xl2,
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomWidth: 0,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.15)',
    marginTop: 12,
    marginBottom: 8,
  },
  title: {
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
});
