import React from 'react';
import {StyleSheet} from 'react-native';
import renderer, {act, ReactTestRenderer} from 'react-test-renderer';
import {Provider} from 'react-redux';
import {configureStore} from '@reduxjs/toolkit';
import {SafeAreaProvider} from 'react-native-safe-area-context';

jest.mock('react-native-pager-view', () => {
  const ReactMock = require('react');
  const {View: MockView} = require('react-native');
  return {
    __esModule: true,
    default: ReactMock.forwardRef((props: any, ref: any) => {
      ReactMock.useImperativeHandle(ref, () => ({setPage: jest.fn()}));
      return <MockView>{props.children}</MockView>;
    }),
  };
});
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({goBack: jest.fn()}),
}));
jest.mock('../src/services/mushafLocalStore', () => ({
  useOptionalMushafLocalStoreData: () => ({pageMap: {}, surahMap: {}}),
  useMushafLocalStoreData: () => ({pageMap: {}, surahMap: {}}),
}));
jest.mock('../src/components/QuranPager/components', () => {
  const {View: MockView} = require('react-native');
  return {PageContainer: () => <MockView />};
});
jest.mock('../src/components/shared/BottomSheet', () => {
  const {View: MockView} = require('react-native');
  return {
    __esModule: true,
    default: ({
      visible,
      children,
    }: {
      visible: boolean;
      children: React.ReactNode;
    }) =>
      visible ? <MockView testID="bottom-sheet">{children}</MockView> : null,
  };
});

import memorizationSelectionReducer, {
  setPendingStartVerse,
  addVerseRange,
  clearMergeEvent,
} from '../src/features/Memorization/memorizationSelectionSlice';
import QuranPager from '../src/components/QuranPager';
import Toast from '../src/components/shared/Toast';
import Button from '../src/components/shared/Button';
import i18n from '../src/i18n';

function makeStore() {
  return configureStore({
    reducer: {memorizationSelection: memorizationSelectionReducer},
  });
}
type Store = ReturnType<typeof makeStore>;

async function renderPager(store: Store) {
  let tree!: ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(
      <SafeAreaProvider
        initialMetrics={{
          frame: {x: 0, y: 0, width: 411, height: 914},
          insets: {top: 0, left: 0, right: 0, bottom: 0},
        }}>
        <Provider store={store}>
          <QuranPager selectionMode initialPage={604} onSave={jest.fn()} />
        </Provider>
      </SafeAreaProvider>,
    );
  });
  return tree;
}

const pendingTitle = () => i18n.t('memorization.selection.pendingToastTitle');
const mergeTitle = () => i18n.t('memorization.selection.mergeToastTitle');

const toasts = (tree: ReactTestRenderer, variant: 'pending' | 'merge') =>
  tree.root.findAll(
    node =>
      node.type === Toast &&
      node.props.variant === variant &&
      node.props.visible,
  );

const showSelectionButtons = (tree: ReactTestRenderer) =>
  tree.root.findAll(
    node =>
      node.type === Button &&
      typeof node.props.title === 'string' &&
      node.props.title.startsWith(
        i18n.t('memorization.selection.showSelection'),
      ),
  );

// The wrapper that hides the button while a toast shows.
const buttonHidden = (tree: ReactTestRenderer) => {
  const button = showSelectionButtons(tree)[0];
  const wrapper = button.parent!;
  return StyleSheet.flatten(wrapper.props.style)?.opacity === 0;
};

beforeAll(async () => {
  await i18n.changeLanguage('ar');
});

describe('QuranPager range banner in the bottom toolbar', () => {
  it('shows the pending toast in place of the show-selection button', async () => {
    const store = makeStore();
    const tree = await renderPager(store);
    expect(toasts(tree, 'pending')).toHaveLength(0);
    expect(buttonHidden(tree)).toBe(false);

    await act(async () => {
      store.dispatch(setPendingStartVerse('112:1'));
    });

    expect(toasts(tree, 'pending')).toHaveLength(1);
    expect(toasts(tree, 'pending')[0].props.title).toBe(pendingTitle());
    expect(toasts(tree, 'merge')).toHaveLength(0);
    // Button is still mounted but hidden, and nothing floats over the page.
    expect(showSelectionButtons(tree)).toHaveLength(1);
    expect(buttonHidden(tree)).toBe(true);
    // The toast lives inside the toolbar, next to the button's slot.
    const toast = toasts(tree, 'pending')[0];
    let insideToolbar = false;
    for (let n = toast.parent; n; n = n.parent) {
      const style = StyleSheet.flatten(n.props.style);
      if (
        style?.justifyContent === 'space-between' &&
        style?.flexDirection === 'row'
      ) {
        insideToolbar = true;
      }
    }
    expect(insideToolbar).toBe(true);
  });

  it('shows the merge toast, then brings the button back after it is dismissed', async () => {
    const store = makeStore();
    const tree = await renderPager(store);

    await act(async () => {
      store.dispatch(addVerseRange({startKey: '112:1', endKey: '112:2'}));
      store.dispatch(addVerseRange({startKey: '112:2', endKey: '112:3'}));
    });
    expect(store.getState().memorizationSelection.mergeEvent).not.toBeNull();
    expect(toasts(tree, 'merge')).toHaveLength(1);
    expect(toasts(tree, 'merge')[0].props.title).toBe(mergeTitle());
    expect(toasts(tree, 'pending')).toHaveLength(0);
    expect(buttonHidden(tree)).toBe(true);

    await act(async () => {
      store.dispatch(clearMergeEvent());
    });
    expect(toasts(tree, 'merge')).toHaveLength(0);
    expect(buttonHidden(tree)).toBe(false);
  });

  it('auto-dismisses the merge toast after 2.8s and restores the button', async () => {
    jest.useFakeTimers();
    const store = makeStore();
    const tree = await renderPager(store);
    await act(async () => {
      store.dispatch(addVerseRange({startKey: '112:1', endKey: '112:2'}));
      store.dispatch(addVerseRange({startKey: '112:2', endKey: '112:3'}));
    });
    expect(toasts(tree, 'merge')).toHaveLength(1);

    await act(async () => {
      jest.advanceTimersByTime(2800);
    });
    expect(toasts(tree, 'merge')).toHaveLength(0);
    expect(buttonHidden(tree)).toBe(false);
    jest.useRealTimers();
  });

  it('brings the button back when the pending start is cleared', async () => {
    const store = makeStore();
    const tree = await renderPager(store);
    await act(async () => {
      store.dispatch(setPendingStartVerse('112:1'));
    });
    expect(buttonHidden(tree)).toBe(true);

    await act(async () => {
      store.dispatch(setPendingStartVerse(null));
    });
    expect(toasts(tree, 'pending')).toHaveLength(0);
    expect(buttonHidden(tree)).toBe(false);
  });

  it('keeps the button available while the selection sheet is open', async () => {
    const store = makeStore();
    const tree = await renderPager(store);
    await act(async () => {
      store.dispatch(addVerseRange({startKey: '112:1', endKey: '112:2'}));
    });
    await act(async () => {
      showSelectionButtons(tree)[0].props.onPress();
    });
    expect(
      tree.root.findAll(
        n => n.props.testID === 'bottom-sheet' && typeof n.type === 'string',
      ),
    ).toHaveLength(1);

    // e.g. undo back to a pending start while the sheet is open
    await act(async () => {
      store.dispatch(setPendingStartVerse('112:4'));
    });
    expect(toasts(tree, 'pending')).toHaveLength(0);
    expect(buttonHidden(tree)).toBe(false);

    // Closing the sheet shows the pending toast again.
    await act(async () => {
      showSelectionButtons(tree)[0].props.onPress();
    });
    expect(toasts(tree, 'pending')).toHaveLength(1);
    expect(buttonHidden(tree)).toBe(true);
  });
});
