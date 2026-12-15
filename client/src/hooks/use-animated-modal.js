/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import classNames from 'classnames';

const CLOSE_DURATION_MS = 150;

export default (onClose) => {
  const [isClosing, setIsClosing] = useState(false);
  const isClosingRef = useRef(false);
  const timerRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(
    () => () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    },
    [],
  );

  const handleClose = useCallback((...args) => {
    if (isClosingRef.current) {
      return;
    }

    const callback = onCloseRef.current;
    if (!callback) {
      return;
    }

    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      callback(...args);
      return;
    }

    isClosingRef.current = true;
    setIsClosing(true);

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      isClosingRef.current = false;
      callback(...args);
    }, CLOSE_DURATION_MS);
  }, []);

  const getModalProps = useCallback(
    (className, dimmer) => {
      let nextDimmer = dimmer;

      if (isClosing) {
        if (dimmer && typeof dimmer === 'object') {
          nextDimmer = {
            ...dimmer,
            className: classNames(dimmer.className, 'planka-dimmer-closing'),
          };
        } else if (dimmer === 'blurring') {
          nextDimmer = {
            blurring: true,
            className: 'planka-dimmer-closing',
          };
        } else if (dimmer === 'inverted') {
          nextDimmer = {
            inverted: true,
            className: 'planka-dimmer-closing',
          };
        } else {
          nextDimmer = {
            className: 'planka-dimmer-closing',
          };
        }
      }

      return {
        className: classNames(className, isClosing && 'planka-modal-closing'),
        dimmer: nextDimmer,
      };
    },
    [isClosing],
  );

  return [handleClose, getModalProps, isClosing];
};
