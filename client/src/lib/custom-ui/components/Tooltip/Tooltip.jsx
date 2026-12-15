/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback, useMemo } from 'react';
import PropTypes from 'prop-types';
import { Popup as SemanticUIPopup, Ref } from 'semantic-ui-react';

import Config from '../../../../constants/Config';

import styles from './Tooltip.module.css';

// Semantic UI only enables preventOverflow with an offset, so tooltips near the viewport edge get clipped.
const POPPER_MODIFIERS = [
  {
    name: 'preventOverflow',
    enabled: true,
    options: {
      padding: 8,
    },
  },
];

const callAll =
  (...callbacks) =>
  (...args) => {
    callbacks.forEach((callback) => {
      if (callback) {
        callback(...args);
      }
    });
  };

const assignRef = (ref, value) => {
  if (!ref) {
    return;
  }

  if (typeof ref === 'function') {
    ref(value);
  } else {
    // eslint-disable-next-line no-param-reassign
    ref.current = value;
  }
};

const MemoTooltip = React.memo(
  ({
    children,
    content,
    disabled,
    position,
    'aria-label': ariaLabel,
    onClick,
    onFocus,
    onBlur,
    onMouseEnter,
    onMouseLeave,
    forwardedRef,
    ...props
  }) => {
    const childRef = children.ref;

    const handleTriggerRef = useCallback(
      (node) => {
        assignRef(childRef, node);
        assignRef(forwardedRef, node);
      },
      [childRef, forwardedRef],
    );

    const handleClick = useMemo(
      () => callAll(children.props.onClick, onClick),
      [children.props.onClick, onClick],
    );

    const handleFocus = useMemo(
      () => callAll(children.props.onFocus, onFocus),
      [children.props.onFocus, onFocus],
    );

    const handleBlur = useMemo(
      () => callAll(children.props.onBlur, onBlur),
      [children.props.onBlur, onBlur],
    );

    const handleMouseEnter = useMemo(
      () => callAll(children.props.onMouseEnter, onMouseEnter),
      [children.props.onMouseEnter, onMouseEnter],
    );

    const handleMouseLeave = useMemo(
      () => callAll(children.props.onMouseLeave, onMouseLeave),
      [children.props.onMouseLeave, onMouseLeave],
    );

    const trigger = useMemo(() => {
      const contentAriaLabel = typeof content === 'string' ? content : undefined;

      const element = React.cloneElement(children, {
        ...props,
        'aria-label': children.props['aria-label'] || ariaLabel || contentAriaLabel,
        onClick: handleClick,
        onFocus: handleFocus,
        onBlur: handleBlur,
        onMouseEnter: handleMouseEnter,
        onMouseLeave: handleMouseLeave,
      });

      return (
        <Ref
          innerRef={handleTriggerRef}
          onClick={handleClick}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          {element}
        </Ref>
      );
    }, [
      children,
      content,
      props,
      ariaLabel,
      handleTriggerRef,
      handleClick,
      handleFocus,
      handleBlur,
      handleMouseEnter,
      handleMouseLeave,
    ]);

    if (disabled || !content || Config.IS_TOUCH_PRIMARY) {
      return trigger;
    }

    return (
      <SemanticUIPopup
        basic
        inverted
        trigger={trigger}
        content={content}
        on={['hover', 'focus']}
        position={position}
        popperModifiers={POPPER_MODIFIERS}
        className={styles.wrapper}
      />
    );
  },
);

MemoTooltip.propTypes = {
  children: PropTypes.element.isRequired,
  content: PropTypes.node.isRequired,
  disabled: PropTypes.bool,
  'aria-label': PropTypes.string,
  onClick: PropTypes.func,
  onFocus: PropTypes.func,
  onBlur: PropTypes.func,
  onMouseEnter: PropTypes.func,
  onMouseLeave: PropTypes.func,
  forwardedRef: PropTypes.oneOfType([
    PropTypes.func,
    PropTypes.shape({ current: PropTypes.instanceOf(Element) }),
  ]),
  position: PropTypes.string,
};

MemoTooltip.defaultProps = {
  disabled: false,
  'aria-label': undefined,
  onClick: undefined,
  onFocus: undefined,
  onBlur: undefined,
  onMouseEnter: undefined,
  onMouseLeave: undefined,
  forwardedRef: undefined,
  position: 'top center',
};

const Tooltip = React.forwardRef((props, ref) => (
  // eslint-disable-next-line react/jsx-props-no-spreading
  <MemoTooltip {...props} forwardedRef={ref} />
));

Tooltip.displayName = 'Tooltip';

export default Tooltip;
