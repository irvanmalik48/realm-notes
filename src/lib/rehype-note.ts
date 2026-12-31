import type { Element, ElementContent, Root } from "hast";

const textOf = (node: ElementContent): string =>
  node.type === "text"
    ? node.value
    : node.type === "element" && !/^(?:ul|ol)$/.test(node.tagName)
      ? node.children.map(textOf).join("")
      : "";

const findBox = (node: Element): Element | undefined => {
  for (const child of node.children) {
    if (child.type !== "element" || /^(?:ul|ol)$/.test(child.tagName)) continue;
    const box = child.tagName === "input" ? child : findBox(child);
    if (box) return box;
  }
};

function mark(node: Root | Element) {
  for (const child of node.children) {
    if (child.type !== "element") continue;
    const offset = child.position?.start.offset;
    if (child.tagName === "li" && offset !== undefined) {
      const box = findBox(child);
      if (box) {
        box.properties.dataOffset = offset;
        box.properties.dataLabel = textOf(child).trim();
      }
    }
    mark(child);
  }
}

/** Tells each checkbox of a checklist where its item starts in the text, and what it says. */
export const rehypeTasks = () => mark;

/** Gives HTML between paragraphs, which is shown as text, a paragraph of its own. */
export const rehypeHtmlText = () => (tree: Root) => {
  tree.children = tree.children.map((child) =>
    (child.type as string) === "raw" && "value" in child
      ? {
          type: "element",
          tagName: "p",
          properties: {},
          children: [{ type: "text", value: child.value }],
        }
      : child,
  );
};
