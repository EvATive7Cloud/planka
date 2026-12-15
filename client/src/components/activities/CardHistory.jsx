import React from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';

const CardHistory = React.memo(({ type, data }) => {
  const [t] = useTranslation();
  const translate = (key) => t(`common.cardHistory.${key}`);
  const format = (field, value) => {
    if (value === null) return translate('empty');
    if (field === 'isDueCompleted') return translate(value ? 'complete' : 'incomplete');
    if (field === 'dueDate') return new Date(value).toLocaleString();
    return value;
  };
  const { label, attachment, changes } = data;
  return (
    <>
      {translate(type)}
      {label && ' '}
      {label && [label.name, label.color].filter(Boolean).join(' · ')}
      {attachment && ' '}
      {attachment && attachment.name}
      {changes &&
        Object.entries(changes).map(([field, change]) => {
          const comparison = ['before', 'after'].map((key) => (
            <div key={key} style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
              <strong>{translate(key)}: </strong>
              {format(field, change[key])}
            </div>
          ));
          return field === 'description' ? (
            <details key={field}>
              <summary style={{ cursor: 'pointer' }}>{translate(field)}</summary>
              {comparison}
            </details>
          ) : (
            <div key={field}>
              {translate(field)}: {format(field, change.before)} → {format(field, change.after)}
            </div>
          );
        })}
    </>
  );
});

CardHistory.propTypes = {
  type: PropTypes.string.isRequired,
  data: PropTypes.object.isRequired, // eslint-disable-line react/forbid-prop-types
};

export default CardHistory;
