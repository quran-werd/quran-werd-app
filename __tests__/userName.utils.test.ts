import {
  composeName,
  displayUserName,
  namePartsFromUser,
  sameNameParts,
  withNameDirection,
} from '../src/utils/userName.utils';

const ar = (l: 'bin' | 'bint') => (l === 'bin' ? 'بن' : 'بنت');

describe('userName utils', () => {
  it('composes «الاسم بن/بنت الأب» and drops the link without a father name', () => {
    expect(
      composeName(
        {firstName: ' أسامة ', lineage: 'bin', fatherName: 'أحمد'},
        ar,
      ),
    ).toBe('أسامة بن أحمد');
    expect(
      composeName(
        {firstName: 'مريم', lineage: 'bint', fatherName: 'عمران'},
        ar,
      ),
    ).toBe('مريم بنت عمران');
    expect(
      composeName({firstName: 'مريم', lineage: 'bint', fatherName: '  '}, ar),
    ).toBe('مريم');
    expect(
      composeName({firstName: '', lineage: 'bin', fatherName: 'أحمد'}, ar),
    ).toBe('');
  });

  it('prefills from saved parts, or the first word of a legacy name', () => {
    expect(
      namePartsFromUser({
        name: 'x',
        firstName: 'مريم',
        lineage: 'bint',
        fatherName: 'عمران',
      }),
    ).toEqual({firstName: 'مريم', lineage: 'bint', fatherName: 'عمران'});
    expect(namePartsFromUser({name: '  Osama   Thabet '})).toEqual({
      firstName: 'Osama',
      lineage: 'bin',
      fatherName: '',
    });
    expect(namePartsFromUser(null)).toEqual({
      firstName: '',
      lineage: 'bin',
      fatherName: '',
    });
  });

  it('shows the composed name when parts exist, else the legacy name', () => {
    const en = (l: 'bin' | 'bint') => (l === 'bin' ? 'son of' : 'daughter of');
    expect(
      displayUserName(
        {
          name: 'أسامة بن أحمد',
          firstName: 'أسامة',
          lineage: 'bin',
          fatherName: 'أحمد',
        },
        en,
      ),
    ).toBe('أسامة son of أحمد');
    expect(displayUserName({name: 'Emu Tester'}, en)).toBe('Emu Tester');
  });

  it('ignores the lineage when there is no father name', () => {
    expect(
      sameNameParts(
        {firstName: 'أ', lineage: 'bin', fatherName: ''},
        {firstName: 'أ ', lineage: 'bint', fatherName: ''},
      ),
    ).toBe(true);
    expect(
      sameNameParts(
        {firstName: 'أ', lineage: 'bin', fatherName: 'ب'},
        {firstName: 'أ', lineage: 'bint', fatherName: 'ب'},
      ),
    ).toBe(false);
  });

  it('prefixes an RLM only in RTL', () => {
    expect(withNameDirection('Maryam بنت Imran', true)).toBe(
      '\u200FMaryam بنت Imran',
    );
    expect(withNameDirection('Maryam', false)).toBe('Maryam');
    expect(withNameDirection('', true)).toBe('');
  });
});
