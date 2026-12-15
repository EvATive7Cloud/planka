/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback } from 'react';
import classNames from 'classnames';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Tab } from 'semantic-ui-react';

import selectors from '../../../selectors';
import entryActions from '../../../entry-actions';

import styles from './AppearancePane.module.scss';

const APPEARANCE_OPTIONS = ['system', 'light', 'dark'];

const ACCENT_COLORS = ['blue', 'indigo', 'violet', 'rose', 'orange', 'teal'];

const APPEARANCE_TRANSLATION_KEYS = {
  system: 'common.themeSystem',
  light: 'common.themeLight',
  dark: 'common.themeDark',
};

const ACCENT_TRANSLATION_KEYS = {
  indigo: 'common.accentIndigo',
  blue: 'common.accentBlue',
  violet: 'common.accentViolet',
  rose: 'common.accentRose',
  orange: 'common.accentOrange',
  teal: 'common.accentTeal',
};

const DENSITY_OPTIONS = ['comfortable', 'compact'];

const DENSITY_TRANSLATION_KEYS = {
  comfortable: 'common.densityComfortable',
  compact: 'common.densityCompact',
};

const AppearancePane = React.memo(() => {
  const user = useSelector(selectors.selectCurrentUser);

  const dispatch = useDispatch();
  const [t] = useTranslation();

  const handleAppearanceClick = useCallback(
    (appearance) => {
      dispatch(entryActions.updateCurrentUser({ appearance }));
    },
    [dispatch],
  );

  const handleAccentClick = useCallback(
    (accentColor) => {
      dispatch(entryActions.updateCurrentUser({ accentColor }));
    },
    [dispatch],
  );

  const handleDensityClick = useCallback(
    (density) => {
      dispatch(entryActions.updateCurrentUser({ density }));
    },
    [dispatch],
  );

  return (
    <Tab.Pane attached={false} className={styles.wrapper}>
      <div className={styles.field}>
        <span className={styles.label}>{t('common.theme')}</span>
        <div className={styles.options} role="radiogroup" aria-label={t('common.theme')}>
          {APPEARANCE_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={user.appearance === option}
              className={classNames(
                styles.option,
                user.appearance === option && styles.optionActive,
              )}
              onClick={() => handleAppearanceClick(option)}
            >
              {t(APPEARANCE_TRANSLATION_KEYS[option])}
            </button>
          ))}
        </div>
      </div>
      <div className={styles.field}>
        <span className={styles.label}>{t('common.accentColor')}</span>
        <div className={styles.swatches} role="radiogroup" aria-label={t('common.accentColor')}>
          {ACCENT_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              role="radio"
              aria-checked={user.accentColor === color}
              title={t(ACCENT_TRANSLATION_KEYS[color])}
              aria-label={t(ACCENT_TRANSLATION_KEYS[color])}
              className={classNames(
                styles.swatch,
                styles[`swatch${color[0].toUpperCase()}${color.slice(1)}`],
                user.accentColor === color && styles.swatchActive,
              )}
              onClick={() => handleAccentClick(color)}
            />
          ))}
        </div>
      </div>
      <div className={styles.field}>
        <span className={styles.label}>{t('common.density')}</span>
        <div className={styles.options} role="radiogroup" aria-label={t('common.density')}>
          {DENSITY_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={user.density === option}
              className={classNames(styles.option, user.density === option && styles.optionActive)}
              onClick={() => handleDensityClick(option)}
            >
              {t(DENSITY_TRANSLATION_KEYS[option])}
            </button>
          ))}
        </div>
      </div>
    </Tab.Pane>
  );
});

export default AppearancePane;
