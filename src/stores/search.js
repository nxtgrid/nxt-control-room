import { defineStore } from 'pinia';

export const useSearchStore = defineStore('search', {
  state: () => ({
    _searchValue: '',
    _queryParams: {
      search: '',
      preferred_type: 'meters',
      limit: 25,
      offset: 0,
    },
    _result: null,
    _loading: false,
  }),

  getters: {
    searchValue: state => state._searchValue,
    result: state => state._result,
    queryParams: state => state._queryParams,
    loading: state => state._loading,
  },

  actions: {
    setSearchValue(value) {
      this._searchValue = value;
    },

    setQueryParams(params) {
      this._queryParams = {
        ...this._queryParams,
        ...params,
      };
    },

    setResult(result) {
      this._result = result;
    },

    setLoading(bool) {
      this._loading = bool;
    },
  },
});
