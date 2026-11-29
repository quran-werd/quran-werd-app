import React from 'react';
import {View} from 'react-native';
import renderer, {act, ReactTestRenderer} from 'react-test-renderer';
import {Provider} from 'react-redux';
import {configureStore} from '@reduxjs/toolkit';

jest.mock('../src/components/shared/BottomSheet', () => {
  const {View: MockView} = require('react-native');
  return {
    __esModule: true,
    default: ({visible, children}: {visible: boolean; children: React.ReactNode}) =>
      visible ? <MockView>{children}</MockView> : null,
  };
});
jest.mock('../src/components/MemorizedRangeItem', () => {
  const {View: MockView} = require('react-native');
  return {__esModule: true, default: () => <MockView testID="range-item" />};
});

import memorizationSelectionReducer, {
  addVerseRange,
} from '../src/features/Memorization/memorizationSelectionSlice';
import {MemorizationSelectionSheet} from '../src/components/QuranPager/components/MemorizationSelectionSheet';
import Button from '../src/components/shared/Button';
import i18n from '../src/i18n';

function makeStore() {
  const store = configureStore({
    reducer: {memorizationSelection: memorizationSelectionReducer},
  });
  store.dispatch(addVerseRange({startKey: '2:73', endKey: '2:75'}));
  return store;
}

async function render(onSave: jest.Mock) {
  const store = makeStore();
  let tree!: ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(
      <Provider store={store}>
        <View>
          <MemorizationSelectionSheet
            visible
            onClose={jest.fn()}
            onSave={onSave}
            verses={[]}
          />
        </View>
      </Provider>,
    );
  });
  return {tree, store};
}

const saveButton = (tree: ReactTestRenderer) =>
  tree.root.find(
    node =>
      node.type === Button &&
      node.props.title === i18n.t('memorization.selection.saveButton'),
  );

const errorBanners = (tree: ReactTestRenderer) =>
  tree.root.findAll(node => node.props.testID === 'error-banner' && typeof node.type === 'string');

beforeAll(async () => {
  await i18n.changeLanguage('ar');
});

describe('MemorizationSelectionSheet save', () => {
  it('shows the server error, keeps the selection and the sheet open on failure', async () => {
    const message = 'تعذّر حفظ النطاقات (400: Memorization validation failed)';
    const onSave = jest.fn().mockRejectedValue(message);
    const {tree, store} = await render(onSave);

    await act(async () => {
      await saveButton(tree).props.onPress();
    });

    expect(onSave).toHaveBeenCalledWith([
      expect.objectContaining({chapterId: 2, startVerse: 73, endVerse: 75}),
    ]);
    expect(errorBanners(tree)).toHaveLength(1);
    expect(JSON.stringify(tree.toJSON())).toContain(message);
    // Selection kept so the user can retry; no success view.
    expect(store.getState().memorizationSelection.ranges).toHaveLength(1);
    expect(saveButton(tree).props.loading).toBe(false);
    expect(JSON.stringify(tree.toJSON())).not.toContain(
      i18n.t('memorization.selection.successTitle'),
    );
  });

  it('shows loading while saving and success only after the server confirms', async () => {
    let resolve!: () => void;
    const onSave = jest.fn(
      () => new Promise<void>(r => {
        resolve = r;
      }),
    );
    const {tree, store} = await render(onSave);

    let pending!: Promise<void>;
    await act(async () => {
      pending = saveButton(tree).props.onPress();
    });
    expect(saveButton(tree).props.loading).toBe(true);
    expect(store.getState().memorizationSelection.ranges).toHaveLength(1);

    await act(async () => {
      resolve();
      await pending;
    });
    expect(store.getState().memorizationSelection.ranges).toHaveLength(0);
    expect(JSON.stringify(tree.toJSON())).toContain(
      i18n.t('memorization.selection.successTitle'),
    );
    expect(errorBanners(tree)).toHaveLength(0);
  });
});
