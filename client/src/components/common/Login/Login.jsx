/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React from 'react';
import { useSelector } from 'react-redux';
import { Loader } from 'semantic-ui-react';

import selectors from '../../../selectors';
import Content from './Content';

import styles from './Login.module.scss';

const Login = React.memo(() => {
  const isInitializing = useSelector(selectors.selectIsInitializing);

  return (
    <div className={styles.wrapper}>
      {isInitializing ? (
        <div className={styles.loaderWrap}>
          <Loader active inline="centered" size="small" />
        </div>
      ) : (
        <Content />
      )}
    </div>
  );
});

export default Login;
