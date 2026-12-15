/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback, useMemo } from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import { Modal } from 'semantic-ui-react';

import useClosable from './use-closable';
import useAnimatedModal from './use-animated-modal';
import { ClosableContext } from '../contexts';

export default (initialClosableValue) => {
  const [isClosableActiveRef, activateClosable, deactivateClosable, setIsClosableActive] =
    useClosable(initialClosableValue);

  const closableContextValue = useMemo(
    () => [activateClosable, deactivateClosable, setIsClosableActive],
    [activateClosable, deactivateClosable, setIsClosableActive],
  );

  const ClosableModal = useMemo(() => {
    // eslint-disable-next-line no-shadow
    const ClosableModal = React.memo(({ className, closeIcon, dimmer, onClose, ...props }) => {
      const [t] = useTranslation();
      const [handleAnimatedClose, getModalProps] = useAnimatedModal(onClose);

      const handleClose = useCallback(
        (event) => {
          if (isClosableActiveRef.current) {
            if (closeIcon && event.type === 'click') {
              if (!event.currentTarget.classList.contains('close')) {
                return;
              }
            } else {
              return;
            }
          }

          if (onClose) {
            handleAnimatedClose();
          }
        },
        [closeIcon, onClose, handleAnimatedClose],
      );

      const semanticCloseIcon =
        closeIcon === true
          ? {
              name: 'close',
              'aria-label': t('action.close'),
              title: t('action.close'),
            }
          : closeIcon;

      return (
        <ClosableContext.Provider value={closableContextValue}>
          <Modal
            open
            {...props} // eslint-disable-line react/jsx-props-no-spreading
            {...getModalProps(className, dimmer)} // eslint-disable-line react/jsx-props-no-spreading
            closeIcon={semanticCloseIcon}
            onClose={handleClose}
          />
        </ClosableContext.Provider>
      );
    });

    ClosableModal.propTypes = {
      className: PropTypes.string,
      closeIcon: PropTypes.oneOfType([
        PropTypes.bool,
        PropTypes.shape({
          name: PropTypes.string,
          'aria-label': PropTypes.string,
          title: PropTypes.string,
        }),
      ]),
      dimmer: PropTypes.oneOfType([PropTypes.bool, PropTypes.string, PropTypes.object]),
      onClose: PropTypes.func,
    };

    ClosableModal.defaultProps = {
      className: undefined,
      closeIcon: undefined,
      dimmer: undefined,
      onClose: undefined,
    };

    ClosableModal.Header = Modal.Header;
    ClosableModal.Content = Modal.Content;
    ClosableModal.Actions = Modal.Actions;

    return ClosableModal;
  }, [isClosableActiveRef, closableContextValue]);

  return [
    ClosableModal,
    isClosableActiveRef,
    activateClosable,
    deactivateClosable,
    setIsClosableActive,
  ];
};
