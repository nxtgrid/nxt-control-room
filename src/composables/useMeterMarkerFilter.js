import { ref, computed, capitalize } from 'vue';
import { compose, map, path, toLower, uniq } from 'ramda';

const deriveFilterPath = type => {
  switch(type) {
    case 'issue':
      return [ 'issue', 'issue_type' ];
    default:
      return [ 'issue', 'issue_type' ];
  }
};

export const useMeterMarkerFilter = (entries, type) => {
  const filterValue = ref('NONE');
  const getFilterValue = path(deriveFilterPath(type));

  const filterOptions = computed(() => {
    const derivedOptions = compose(
      map(value => ({
        label: capitalize(value
          .split('_')
          .map(toLower)
          .join(' ')),
        value,
      })),
      uniq,
      map(getFilterValue),
    )(entries.value);

    return [
      {
        label: 'All',
        value: 'NONE',
      },
      ...derivedOptions,
    ];
  });

  const filteredEntries = computed(() => {
    if(filterValue.value === 'NONE') return entries.value;
    return entries.value.filter(entry => getFilterValue(entry) === filterValue.value);
  });

  return {
    filterValue,
    filterOptions,
    filteredEntries,
  };
};
