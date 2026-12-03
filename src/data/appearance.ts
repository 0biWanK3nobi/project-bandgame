import type { OpenPeepsAppearance } from './types';
export const OPEN_PEEPS_HEADS = ['afro','bangs','bangs2','bantuKnots','bear','bun','bun2','buns','cornrows','cornrows2','dreads1','dreads2','flatTop','flatTopLong','grayBun','grayMedium','grayShort','hatBeanie','hatHip','hijab','long','longAfro','longBangs','longCurly','medium1','medium2','medium3','mediumBangs','mediumBangs2','mediumBangs3','mediumStraight','mohawk','mohawk2','noHair1','noHair2','noHair3','pomp','shaved1','shaved2','shaved3','short1','short2','short3','short4','short5','turban','twists','twists2'] as const;
export const OPEN_PEEPS_EXPRESSIONS = ['angryWithFang','awe','blank','calm','cheeky','concerned','concernedFear','contempt','cute','cyclops','driven','eatingHappy','explaining','eyesClosed','fear','hectic','lovingGrin1','lovingGrin2','monster','old','rage','serious','smile','smileBig','smileLOL','smileTeethGap','solemn','suspicious','tired','veryAngry'] as const;
export const OPEN_PEEPS_FACIAL_HAIR = ['chin','full','full2','full3','full4','goatee1','goatee2','moustache1','moustache2','moustache3','moustache4','moustache5','moustache6','moustache7','moustache8','moustache9'] as const;
export const OPEN_PEEPS_ACCESSORIES = ['eyepatch','glasses','glasses2','glasses3','glasses4','glasses5','sunglasses','sunglasses2'] as const;
export const DEFAULT_OPEN_PEEPS_APPEARANCE: OpenPeepsAppearance = { seed:'bandgame-musician', headVariant:'short1', expressionVariant:'smile', facialHairVariant:'', facialHairProbability:0, accessoriesVariant:'', accessoriesProbability:0, skinColor:'#c98762', clothingColor:'#754b3e', backgroundColor:'#665f58' };
export function isOpenPeepsAppearance(value: unknown): value is OpenPeepsAppearance {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<OpenPeepsAppearance>;
  const color = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);
  return typeof item.seed === 'string' && item.seed.length <= 80
    && OPEN_PEEPS_HEADS.includes(item.headVariant as (typeof OPEN_PEEPS_HEADS)[number])
    && OPEN_PEEPS_EXPRESSIONS.includes(item.expressionVariant as (typeof OPEN_PEEPS_EXPRESSIONS)[number])
    && (item.facialHairVariant === '' || OPEN_PEEPS_FACIAL_HAIR.includes(item.facialHairVariant as (typeof OPEN_PEEPS_FACIAL_HAIR)[number]))
    && Number.isInteger(item.facialHairProbability) && item.facialHairProbability! >= 0 && item.facialHairProbability! <= 100
    && (item.accessoriesVariant === '' || OPEN_PEEPS_ACCESSORIES.includes(item.accessoriesVariant as (typeof OPEN_PEEPS_ACCESSORIES)[number]))
    && Number.isInteger(item.accessoriesProbability) && item.accessoriesProbability! >= 0 && item.accessoriesProbability! <= 100
    && color(item.skinColor) && color(item.clothingColor) && color(item.backgroundColor);
}