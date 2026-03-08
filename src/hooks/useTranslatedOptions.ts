import { useTranslation } from './useTranslation';

export function useTranslatedOptions() {
  const { t } = useTranslation();

  return {
    languages: [
      { value: 'english', label: t('options.languages.english') },
      { value: 'bosnian', label: t('options.languages.bosnian') },
    ],
    genders: [
      { value: 'male', label: t('options.genders.male') },
      { value: 'female', label: t('options.genders.female') },
      { value: 'other', label: t('options.genders.other') },
    ],
    hands: [
      { value: 'left', label: t('options.hands.left') },
      { value: 'right', label: t('options.hands.right') },
      { value: 'both', label: t('options.hands.both') },
    ],
    dominantHands: [
      { value: 'left', label: t('options.hands.left') },
      { value: 'right', label: t('options.hands.right') },
    ],
    injuryTypes: [
      { value: 'fracture', label: t('options.injuryTypes.fracture') },
      { value: 'sprain', label: t('options.injuryTypes.sprain') },
      { value: 'tendon-injury', label: t('options.injuryTypes.tendonInjury') },
      { value: 'nerve-damage', label: t('options.injuryTypes.nerveDamage') },
      { value: 'crush-injury', label: t('options.injuryTypes.crushInjury') },
      { value: 'other', label: t('options.injuryTypes.other') },
    ],
  };
}
