/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import upperFirst from 'lodash/upperFirst';
import camelCase from 'lodash/camelCase';
import React, { useMemo } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { useSelector } from 'react-redux';

import selectors from '../../../selectors';

import styles from './LabelChip.module.scss';
import globalStyles from '../../../styles.module.scss';

const Sizes = {
  TINY: 'tiny',
  SMALL: 'small',
  MEDIUM: 'medium',
};

const LabelChip = React.memo(({ id, size, isExcluded, onClick }) => {
  const selectLabelById = useMemo(() => selectors.makeSelectLabelById(), []);

  const label = useSelector((state) => selectLabelById(state, id));

  const colorClassName = globalStyles[`background${upperFirst(camelCase(label.color))}`];

  const contentNode =
    size === Sizes.TINY ? (
      <span
        title={label.name}
        className={classNames(
          styles.wrapper,
          styles.wrapperTiny,
          !label.name && styles.wrapperNameless,
          isExcluded && styles.wrapperExcluded,
          onClick && styles.wrapperHoverable,
        )}
      >
        <span className={classNames(styles.dot, colorClassName)} />
        {label.name && <span className={styles.tinyText}>{label.name}</span>}
      </span>
    ) : (
      <span
        title={label.name}
        className={classNames(
          styles.wrapper,
          !label.name && styles.wrapperNameless,
          styles[`wrapper${upperFirst(size)}`],
          isExcluded && styles.wrapperExcluded,
          onClick && styles.wrapperHoverable,
          colorClassName,
        )}
      >
        {label.name || '\u00A0'}
      </span>
    );

  return onClick ? (
    <button
      data-id={id}
      type="button"
      disabled={label.isDisabled}
      className={styles.button}
      onClick={onClick}
    >
      {contentNode}
    </button>
  ) : (
    contentNode
  );
});

LabelChip.propTypes = {
  id: PropTypes.string.isRequired,
  size: PropTypes.oneOf(Object.values(Sizes)),
  isExcluded: PropTypes.bool,
  onClick: PropTypes.func,
};

LabelChip.defaultProps = {
  size: Sizes.MEDIUM,
  isExcluded: false,
  onClick: undefined,
};

export default LabelChip;
