/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useEffect, useLayoutEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { useSelector } from 'react-redux';
import { ThemeProvider } from '@gravity-ui/uikit';

import selectors from '../../../selectors';

const DARK_MEDIA_QUERY = '(prefers-color-scheme: dark)';

export const getSystemTheme = () =>
  typeof window !== 'undefined' && window.matchMedia && window.matchMedia(DARK_MEDIA_QUERY).matches
    ? 'dark'
    : 'light';

const AppTheme = React.memo(({ children }) => {
  const user = useSelector(selectors.selectCurrentUser);

  const appearance = user ? user.appearance : 'system';
  const accentColor = user ? user.accentColor : 'indigo';
  const density = user ? user.density : 'comfortable';
  const isSidebarCollapsed = user ? user.isSidebarCollapsed : false;

  const [systemTheme, setSystemTheme] = useState(getSystemTheme);

  useEffect(() => {
    if (!window.matchMedia) {
      return undefined;
    }

    const mediaQuery = window.matchMedia(DARK_MEDIA_QUERY);
    const handleChange = (event) => {
      setSystemTheme(event.matches ? 'dark' : 'light');
    };

    mediaQuery.addEventListener('change', handleChange);

    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, []);

  const theme = appearance === 'system' ? systemTheme : appearance || 'system';

  useLayoutEffect(() => {
    const root = document.documentElement;

    root.dataset.theme = theme === 'dark' ? 'dark' : 'light';
    root.dataset.accent = accentColor || 'indigo';
    root.dataset.density = density || 'comfortable';
    root.dataset.sidebar = isSidebarCollapsed ? 'collapsed' : 'expanded';

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#131417' : '#ffffff');
    }
  }, [theme, accentColor, density, isSidebarCollapsed]);

  return <ThemeProvider theme={theme === 'dark' ? 'dark' : 'light'}>{children}</ThemeProvider>;
});

AppTheme.propTypes = {
  children: PropTypes.node.isRequired,
};

export default AppTheme;
