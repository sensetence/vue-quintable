// Rows loaded from the server (`ajaxUrl`).
// Part of VueQuintable (src/components/table/vue-quintable.vue), as src/mixins/ajax.mixin.js is in v2. Its
// watchers stay in the component: the order watchers are created in decides the order of the events they emit.

export default {
  computed: {
    /**
     * Calculates if something is currently loading via ajax
     *
     */
    ajaxLoading() {
      return this.loading || this.fetching;
    },
  },
  methods: {
    // ajaxHeaders: the request's own headers, or null without the option.
    _ajaxHeaders(params) {
      const headers = this.configFinal.ajaxHeaders;
      return typeof headers === "function" ? headers(params) : headers;
    },

    // error slot: loads the current page again.
    _reloadPage() {
      this.loadViaAjax(false, true, "RELOAD");
    },

    _wrapperHeight() {
      const wrapper = this.$refs["height-wrapper"];
      return wrapper ? wrapper.clientHeight : 0;
    },

    /**
     * Load new rows via ajax including filters, search query and pagination
     *
     * @param clearSortAndPage
     * @param clearSelected
     * @param accessor
     */
    loadViaAjax(
      clearSortAndPage = false,
      clearSelected = true,
      accessor = null,
    ) {
      if (this.DEBUG) {
        console.log("CALLED FROM:", accessor);
      }

      const searchLength = this.configFinal.searchLength;
      let query = this.query;

      if (
        query &&
        query.length < searchLength &&
        (this.lastQuery.length < query.length ||
          this.lastQuery.length < searchLength)
      ) {
        // A query below the minimum length that is growing, or whose predecessor was short as well: nothing to do.
        return;
      } else if (!query && this.lastQuery) {
        // The query was cleared: reset the last query, and stop if it was below the minimum length (no search ran).
        const tmp = this.lastQuery;
        this.lastQuery = "";
        if (tmp.length < searchLength) {
          return;
        }
      } else if (query && query.length < searchLength) {
        // A query shortened below the minimum length searches nothing.
        query = "";
      }

      if (this.cancelSource) {
        this.cancelSource.cancel("Operation canceled by the user.");
      }

      // keepRowsWhileLoading: rows already shown stay until the answer replaces them, without the loading slot.
      const keep =
        !!this.configFinal.keepRowsWhileLoading && this.ajaxRows.length > 0;
      if (!keep) {
        this.clearLists(clearSelected);
        this.ajaxRows = [];
      }
      this.refreshing = keep;

      if (clearSortAndPage) {
        this.currentPage = 1;
        this.resetSelect("loadViaAjax method");
      }

      this.loaderHeight = this._wrapperHeight();

      this.fetching = !keep;
      this.ajaxError = null;

      const params = {
        search: query,
        filters: this.filtersFinal,
        perPage: this.currentRowsPerPage,
        page: this.currentPage,
        ...(this.configFinal.columnFilters
          ? { columnFilters: this.columnFilterValues }
          : null),
        hiddenColumns: this.configFinal.columnPicker
          ? this.configFinal.columns.map((c, j) => !!this._isHiddenCol(j))
          : this.configFinal.hiddenCols,
        sort:
          this.numberOfSorts > 0
            ? {
                indexes: this.currentSortIndexes,
                columns: this.sortingColumns,
              }
            : null,
      };

      this.cancelSource = this.axiosFinal.CancelToken.source();

      const method = this.configFinal.requestMethod;
      const request = (headers) =>
        this.axiosFinal.request(this.configFinal.ajaxUrl, {
          method,
          params: method === "GET" ? params : null,
          data: method === "POST" ? params : null,
          cancelToken: this.cancelSource.token,
          headers: {
            "Content-Type": "application/json",
            ...headers,
          },
        });
      // ajaxHeaders: a function may return its headers as a promise (e.g. a token it fetches first); a function that
      // throws fails the request like the server would.
      let pending;
      try {
        const headers = this._ajaxHeaders(params);
        pending =
          headers && typeof headers.then === "function"
            ? headers.then(request)
            : request(headers);
      } catch (error) {
        pending = Promise.reject(error);
      }
      pending
        .then((response) => {
          if (
            !response.data.rows ||
            typeof response.data.rows.length === "undefined"
          ) {
            throw "Response data has to contain rows property. Please see Readme.md for details";
          }

          if (typeof response.data.all === "undefined") {
            throw "Response data has to contain all property. Please see Readme.md for details";
          }

          // storeState / urlState: the restored page is beyond the last now (fewer rows): the first page instead.
          if (
            this._restoredPage !== undefined &&
            params.page === this._restoredPage
          ) {
            this._restoredPage = undefined;
            const perPage = this.currentRowsPerPage;
            const pages =
              perPage === "All"
                ? 1
                : Math.max(1, Math.ceil(response.data.all / perPage));
            if (params.page > pages) {
              this._dropRestoredPage(); // its watcher loads the first page
              return;
            }
          }

          this.ajaxAll = response.data.all;
          this.ajaxPages = Math.max(
            1,
            Math.ceil(response.data.all / this.currentRowsPerPage),
          );

          this.$emit(
            "ajax:rows",
            {
              rows: response.data.rows,
              old: JSON.parse(JSON.stringify(this.ajaxRows)),
              all: this.ajaxAll,
            },
            "ajax:rows",
          );

          if (keep) {
            this.clearLists(clearSelected);
            this.ajaxRows = [];
          }
          if (response.data.all) {
            this.ajaxRows = response.data.rows;
            this.initLists();
          }

          this.fetching = false;
          this.refreshing = false;
        })
        .catch((error) => {
          if (this.axiosFinal.isCancel(error)) {
            console.log("Request canceled", error.message);
          } else {
            this.fetching = false;
            this.refreshing = false;
            // keepRowsWhileLoading: a failed reload shows its error alone, as without the option.
            if (keep) {
              this.clearLists(clearSelected);
              this.ajaxRows = [];
            }
            this.ajaxError = error;
            console.error(error);
            this.$emit("ajax:error", error, "ajax:error");
          }
        });
    },
  },
};
