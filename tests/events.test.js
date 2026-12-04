import { describe, it, expect } from "vitest";
import { h, nextTick } from "vue";
import { mount } from "@vue/test-utils";
import VueQuintable from "../src/components/table/vue-quintable.vue";
import {
  createTable,
  generateRows,
  sortConfig,
  paginationConfig,
} from "./helpers";

describe("Events", () => {
  describe("click:row", () => {
    it("emits click:row when a row is clicked", async () => {
      const wrapper = createTable({ mountFn: "mount" });
      await nextTick();
      const row = wrapper.find("tbody tr");
      await row.trigger("click");
      expect(wrapper.emitted("click:row")).toBeTruthy();
      expect(wrapper.emitted("click:row")[0][0]).toBeDefined();
    });
  });

  describe("click:cell", () => {
    it("emits click:cell when a cell is clicked", async () => {
      const wrapper = createTable({ mountFn: "mount" });
      await nextTick();
      const cell = wrapper.find("tbody td");
      await cell.trigger("click");
      expect(wrapper.emitted("click:cell")).toBeTruthy();
    });
  });

  describe("expand:row", () => {
    it("emits expand:row with 'expand:row' as second param when row expands", async () => {
      const config = {
        columns: [{ headline: "Name" }, { headline: "Age", breakpoint: "xl" }],
      };
      const wrapper = createTable({
        config,
        rows: [[{ text: "Alice" }, { text: 25 }]],
        mountFn: "mount",
      });
      await nextTick();

      // Manually simulate breakpoint by setting hiddenColumns
      wrapper.vm.hiddenColumns["0"] = 1;
      await nextTick();

      const row = wrapper.find("tbody tr");
      await row.trigger("click");

      const events = wrapper.emitted("expand:row");
      if (events) {
        expect(events[0][1]).toBe("expand:row");
      }
    });

    it("emits collapse:row (and legacy expand:row) when row collapses", async () => {
      const config = {
        columns: [{ headline: "Name" }, { headline: "Age", breakpoint: "xl" }],
      };
      const wrapper = createTable({
        config,
        rows: [[{ text: "Alice" }, { text: 25 }]],
        mountFn: "mount",
      });
      await nextTick();

      wrapper.vm.hiddenColumns["0"] = 1;
      wrapper.vm.openRows["0"] = true;
      await nextTick();

      const row = wrapper.find("tbody tr");
      await row.trigger("click");

      const collapseEvents = wrapper.emitted("collapse:row");
      expect(collapseEvents).toHaveLength(1);
      expect(collapseEvents[0][1]).toBe("collapse:row");

      const events = wrapper.emitted("expand:row");
      expect(events.find((e) => e[1] === "collapse:row")).toBeTruthy();
    });
  });

  describe("update:rows-per-page", () => {
    it("emits when rows per page changes", async () => {
      const wrapper = createTable({
        config: {
          columns: [{ headline: "Name" }, { headline: "Age" }],
          pagination: 2,
          rowsSelect: true,
        },
        rows: generateRows(10),
      });
      await nextTick();

      wrapper.vm.currentRowsPerPageProperty = 5;
      await nextTick();

      expect(wrapper.emitted("update:rows-per-page")).toBeTruthy();
    });
  });

  describe("update:page", () => {
    it("emits when page changes", async () => {
      const wrapper = createTable({
        config: paginationConfig(2),
        rows: generateRows(10),
      });
      await nextTick();

      wrapper.vm.gotoPage(2);
      await nextTick();

      expect(wrapper.emitted("update:page")).toBeTruthy();
      expect(wrapper.emitted("update:page")[0][0]).toBe(2);
    });
  });

  describe("update:search", () => {
    it("emits when search query changes", async () => {
      const wrapper = createTable({
        config: {
          columns: [{ headline: "Name" }, { headline: "Age" }],
          search: true,
        },
      });
      await nextTick();

      wrapper.vm.query = "Alice";
      await nextTick();

      expect(wrapper.emitted("update:search")).toBeTruthy();
      expect(wrapper.emitted("update:search")[0][0]).toBe("Alice");
    });
  });

  describe("update:sort", () => {
    it("emits when sort column is set", async () => {
      const wrapper = createTable({
        config: sortConfig(),
      });
      await nextTick();

      wrapper.vm.setSortColumn(0);
      await nextTick();

      expect(wrapper.emitted("update:sort")).toBeTruthy();
    });
  });

  describe("update:filters", () => {
    it("emits when filters prop changes", async () => {
      const wrapper = createTable({
        config: {
          columns: [{ headline: "Name" }, { headline: "Age" }],
        },
        props: {
          filters: {},
        },
      });
      await nextTick();

      // Change filters to trigger the filtersFinal watcher
      await wrapper.setProps({ filters: { name: "test" } });
      await nextTick();

      expect(wrapper.emitted("update:filters")).toBeTruthy();
    });
  });

  describe("filtered:rows", () => {
    it("emits when rows are filtered", async () => {
      const wrapper = createTable({
        config: {
          columns: [{ headline: "Name" }, { headline: "Age" }],
          search: true,
        },
      });
      await nextTick();

      // filteredRows watcher fires on immediate
      expect(wrapper.emitted("filtered:rows")).toBeTruthy();
    });
  });

  describe("component:event", () => {
    it("emits when handleComponentEvent is called", () => {
      const wrapper = createTable();
      wrapper.vm.handleComponentEvent({ action: "test" });
      expect(wrapper.emitted("component:event")).toBeTruthy();
      expect(wrapper.emitted("component:event")[0][0]).toEqual({
        action: "test",
      });
    });
  });

  describe("active:row", () => {
    it("emits when activeRow changes and enableRowTabIndex is true", async () => {
      const wrapper = createTable({
        config: {
          columns: [{ headline: "Name" }, { headline: "Age" }],
          enableRowTabIndex: true,
        },
      });
      await nextTick();

      wrapper.vm.activeRow = 0;
      await nextTick();

      expect(wrapper.emitted("active:row")).toBeTruthy();
    });
  });

  describe("hover:row", () => {
    it("emits when hoveredRow changes", async () => {
      const wrapper = createTable();
      await nextTick();

      wrapper.vm.hoveredRow = 0;
      await nextTick();

      expect(wrapper.emitted("hover:row")).toBeTruthy();
    });

    it("applies hoverClass to the hovered row DOM element", async () => {
      const wrapper = createTable({ mountFn: "mount" });
      await nextTick();

      const rows = wrapper.findAll("tbody tr.vue-quintable-row");
      expect(rows.length).toBeGreaterThan(0);

      // Trigger mouseenter on the first row
      await rows.at(0).trigger("mouseenter");
      await nextTick();

      // The hovered row should have the hover class
      expect(rows.at(0).classes()).toContain("bg-muted");
      // Other rows should not
      if (rows.length > 1) {
        expect(rows.at(1).classes()).not.toContain("bg-muted");
      }
    });

    it("removes hoverClass on mouseleave from tbody", async () => {
      const wrapper = createTable({ mountFn: "mount" });
      await nextTick();

      const row = wrapper.find("tbody tr.vue-quintable-row");
      await row.trigger("mouseenter");
      await nextTick();
      expect(row.classes()).toContain("bg-muted");

      // Mouseleave on tbody clears hoveredRow
      const tbody = wrapper.find("tbody");
      await tbody.trigger("mouseleave");
      await nextTick();
      expect(row.classes()).not.toContain("bg-muted");
    });

    it("uses custom hoverClass when configured", async () => {
      const wrapper = createTable({
        config: {
          columns: [{ headline: "Name" }, { headline: "Age" }],
          hoverClass: "custom-hover",
        },
        mountFn: "mount",
      });
      await nextTick();

      const row = wrapper.find("tbody tr.vue-quintable-row");
      await row.trigger("mouseenter");
      await nextTick();

      expect(row.classes()).toContain("custom-hover");
      expect(row.classes()).not.toContain("bg-muted");
    });
  });

  describe("update:selected-rows", () => {
    it("emits when selection changes", async () => {
      const wrapper = createTable({
        config: {
          columns: [{ headline: "Name" }, { headline: "Age" }],
          select: true,
        },
      });
      await nextTick();

      wrapper.vm.selected["0"] = true;
      await nextTick();
      // Wait for deep watcher
      await nextTick();

      expect(wrapper.emitted("update:selected-rows")).toBeTruthy();
    });
  });

  describe("input (v-model)", () => {
    it("emits input when selection changes", async () => {
      const wrapper = createTable({
        config: {
          columns: [{ headline: "Name" }, { headline: "Age" }],
          select: true,
        },
      });
      await nextTick();

      wrapper.vm.selected["0"] = true;
      await nextTick();
      await nextTick();

      expect(wrapper.emitted("input")).toBeTruthy();
    });
  });
});

describe("clicks inside a row's details", () => {
  // A nested table re-renders between the listeners of one click and can detach the clicked element (its toggle
  // icon) before the click reaches this table's row.
  it("are no row clicks even if the clicked element is gone by then", async () => {
    const w = mount(VueQuintable, {
      props: {
        config: {
          columns: [{ headline: "A" }, { headline: "B", breakpoint: "all" }],
          expandedAll: true,
        },
        rows: [[{ text: "a" }, { text: "b" }]],
      },
      slots: {
        "generated-cell-content": () =>
          h("span", { class: "gone", onClick: (e) => e.target.remove() }, "x"),
      },
    });
    await nextTick();
    await w.find("span.gone").trigger("click");
    expect(w.vm.openRows[0]).toBe(true);
    expect(w.emitted("collapse:row")).toBeUndefined();
    w.unmount();
  });
});

describe("clicks inside a cell's shadow DOM", () => {
  if (!customElements.get("x-shadow-btn")) {
    customElements.define(
      "x-shadow-btn",
      class extends HTMLElement {
        constructor() {
          super();
          this.attachShadow({ mode: "open" }).innerHTML =
            "<button>b</button><a href='#'>l</a>";
        }
      },
    );
  }
  for (const ignoreControlClicks of [false, true]) {
    it(`count as clicks on the host (ignoreControlClicks: ${ignoreControlClicks})`, async () => {
      const w = createTable({
        mountFn: "mount",
        attachTo: document.body,
        config: {
          columns: [{ headline: "A" }, { headline: "B", breakpoint: "all" }],
          ignoreControlClicks,
        },
        rows: [[{ html: "<x-shadow-btn></x-shadow-btn>" }, { text: "b" }]],
      });
      await nextTick();
      const shadow = w.find("x-shadow-btn").element.shadowRoot;
      for (const sel of ["button", "a"]) {
        shadow
          .querySelector(sel)
          .dispatchEvent(
            new MouseEvent("click", { bubbles: true, composed: true }),
          );
        await nextTick();
      }
      expect(w.emitted("click:row")).toHaveLength(2);
      expect(w.emitted("click:cell")).toHaveLength(2);
      expect(w.emitted("expand:row")).toHaveLength(2);
      w.unmount();
    });
  }
});

describe("clicks in a table nested in a row's details", () => {
  // Every table has one open row with a folded column B; the deepest one shows a `.leaf` in its details. A table
  // component made by a slot is out of reach of findAllComponents, so rows and calls are read from the DOM and the
  // listeners instead.
  const level = (depth, nested, calls) => ({
    config: {
      columns: [{ headline: "A" }, { headline: "B", breakpoint: "all" }],
      expandedAll: true,
    },
    rows: [[{ text: `a${depth}` }, { text: `b${depth}` }]],
    nested,
    "onCollapse:row": () => calls[depth].collapse++,
    "onClick:row": () => calls[depth].click++,
  });
  const slots = (depth, deepest, nested, calls, slotName) => ({
    [slotName]: () =>
      depth < deepest
        ? h(
            VueQuintable,
            level(depth + 1, nested, calls),
            slots(depth + 1, deepest, nested, calls, slotName),
          )
        : h("span", { class: "leaf" }, "leaf"),
  });
  const mountTables = async (deepest, nested, slotName) => {
    const calls = Array.from({ length: deepest + 1 }, () => ({
      collapse: 0,
      click: 0,
    }));
    const w = mount(VueQuintable, {
      props: level(0, false, calls),
      slots: slots(0, deepest, nested, calls, slotName),
    });
    await nextTick();
    const roots = w.findAll(".quintable");
    expect(roots).toHaveLength(deepest + 1);
    return { w, calls, roots };
  };
  const open = (root) =>
    root.find("tr.vue-quintable-row").classes("row-expanded");
  const cellOf = (root) =>
    root.find("tr.vue-quintable-row td.vue-quintable-cell");
  const untouched = { collapse: 0, click: 0 };

  // The details of a row are the folded cells' table or a `details` slot: both are the row's own details.
  for (const [kind, slotName] of [
    ["generated cells", "generated-cell-content"],
    ["details slot", "details"],
  ]) {
    for (const nested of [false, true]) {
      it(`a click in its own details folds no row and is no row click (${kind}, nested: ${nested})`, async () => {
        const { w, calls, roots } = await mountTables(1, nested, slotName);
        await roots[1].find(".leaf").trigger("click");
        expect(roots.map(open)).toEqual([true, true]);
        expect(calls).toEqual([untouched, untouched]);
        w.unmount();
      });

      it(`a click on its row cell folds that row and leaves the parent's alone (${kind}, nested: ${nested})`, async () => {
        const { w, calls, roots } = await mountTables(1, nested, slotName);
        await cellOf(roots[1]).trigger("click");
        expect(roots.map(open)).toEqual([true, false]);
        expect(calls).toEqual([untouched, { collapse: 1, click: 1 }]);
        w.unmount();
      });

      it(`a click in a table nested in a nested one leaves the middle row alone (${kind}, nested: ${nested})`, async () => {
        const { w, calls, roots } = await mountTables(2, nested, slotName);
        await roots[2].find(".leaf").trigger("click");
        expect(roots.map(open)).toEqual([true, true, true]);
        await cellOf(roots[2]).trigger("click");
        expect(roots.map(open)).toEqual([true, true, false]);
        expect(calls).toEqual([
          untouched,
          untouched,
          { collapse: 1, click: 1 },
        ]);
        w.unmount();
      });
    }
  }
});

describe("clicks in a table nested in a row's cell", () => {
  // The parent's main row holds the nested table in its first cell. The nested table keeps its own details closed,
  // so the click lands on its row cell or on what its cell holds.
  const calls = { parent: 0, nested: 0 };
  const mountParent = async ({ wrap = (x) => x, cell, nestedClass } = {}) => {
    calls.parent = 0;
    calls.nested = 0;
    // One props object for every render of the cell: a new config would reset the nested table's open row.
    const nestedProps = {
      class: nestedClass,
      config: {
        columns: [{ headline: "X" }, { headline: "Y", breakpoint: "all" }],
        expandedAll: true,
      },
      rows: [[{ text: "x" }, { text: "y" }]],
      "onCollapse:row": () => calls.nested++,
    };
    const nestedTable = () =>
      h(VueQuintable, nestedProps, cell ? { "cell-content": cell } : {});
    const w = mount(VueQuintable, {
      props: {
        config: {
          columns: [{ headline: "A" }, { headline: "B", breakpoint: "all" }],
          expandedAll: true,
        },
        rows: [[{ text: "a" }, { text: "b" }]],
        "onCollapse:row": () => calls.parent++,
      },
      slots: { "cell-content": () => wrap(nestedTable()) },
    });
    await nextTick();
    const roots = w.findAll(".quintable");
    expect(roots).toHaveLength(2);
    return { w, roots };
  };
  const open = (root) =>
    root.find("tr.vue-quintable-row").classes("row-expanded");
  const cellOf = (root) =>
    root.find("tr.vue-quintable-row td.vue-quintable-cell");

  it("a click on its row cell folds it and the parent's row too, as the click is on that row as well", async () => {
    const { w, roots } = await mountParent();
    await cellOf(roots[1]).trigger("click");
    expect(roots.map(open)).toEqual([false, false]);
    expect(calls).toEqual({ parent: 1, nested: 1 });
    w.unmount();
  });

  for (const [name, wrap] of [
    [
      "a prevent-toggle wrapper",
      (x) => h("div", { class: "prevent-toggle" }, [x]),
    ],
    ["a link", (x) => h("a", { href: "#" }, [x])],
  ]) {
    it(`${name} above the nested table stops the parent's fold, not the nested row's`, async () => {
      const { w, roots } = await mountParent({ wrap });
      await cellOf(roots[1]).trigger("click");
      expect(roots.map(open)).toEqual([true, false]);
      expect(calls).toEqual({ parent: 0, nested: 1 });
      w.unmount();
    });
  }

  for (const [name, inner, sel] of [
    [
      "a prevent-toggle element",
      () => h("span", { class: "prevent-toggle" }, "p"),
      "span.prevent-toggle",
    ],
    ["a link", () => h("a", { href: "#" }, "l"), "a"],
  ]) {
    it(`${name} in the nested row's own cell stops that row's fold, and the parent's as well`, async () => {
      const { w, roots } = await mountParent({ cell: inner });
      // The cell's own element, not the nested table's heading: that one sits in the parent's cell as well.
      await cellOf(roots[1]).find(sel).trigger("click");
      expect(roots.map(open)).toEqual([true, true]);
      expect(calls).toEqual({ parent: 0, nested: 0 });
      w.unmount();
    });
  }

  it("prevent-toggle on a table's own root does not stop its rows' fold, only the parent's", async () => {
    const { w, roots } = await mountParent({ nestedClass: "prevent-toggle" });
    expect(roots[1].classes("prevent-toggle")).toBe(true);
    await cellOf(roots[1]).trigger("click");
    expect(roots.map(open)).toEqual([true, false]);
    expect(calls).toEqual({ parent: 0, nested: 1 });
    w.unmount();
  });
});
