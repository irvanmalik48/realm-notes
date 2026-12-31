/** Replaces `from` to `to` with `insert`, and then selects `select`. */
export type Edit = {
  from: number;
  to: number;
  insert: string;
  select: [number, number];
};

/** Puts markers around the selection, or takes them away when it has them already. */
export function wrap(
  text: string,
  start: number,
  end: number,
  before: string,
  after = before,
): Edit {
  const inside = text.slice(start, end);
  if (
    text.slice(start - before.length, start) === before &&
    text.slice(end, end + after.length) === after
  ) {
    const from = start - before.length;
    return {
      from,
      to: end + after.length,
      insert: inside,
      select: [from, from + inside.length],
    };
  }
  const at = start + before.length;
  return {
    from: start,
    to: end,
    insert: before + inside + after,
    select: [at, at + inside.length],
  };
}

/** Starts every selected line with the prefix, or removes it when all of them have it. */
export function prefixLines(
  text: string,
  start: number,
  end: number,
  prefix: string,
): Edit {
  const from = text.lastIndexOf("\n", start - 1) + 1;
  const nextBreak = text.indexOf("\n", end);
  const to = nextBreak === -1 ? text.length : nextBreak;
  const lines = text.slice(from, to).split("\n");
  const remove = lines.every((line) => line.startsWith(prefix));
  const insert = lines
    .map((line) => (remove ? line.slice(prefix.length) : prefix + line))
    .join("\n");
  const caret = from + insert.length;
  return {
    from,
    to,
    insert,
    select: [start === end ? caret : from, caret],
  };
}

/** Puts a block on lines of its own at the selection and selects `focus` in it. */
export function insertBlock(
  text: string,
  start: number,
  end: number,
  block: string,
  focus: [number, number],
): Edit {
  const ahead = text.slice(0, start);
  const lead =
    ahead === "" || ahead.endsWith("\n\n")
      ? ""
      : ahead.endsWith("\n")
        ? "\n"
        : "\n\n";
  const trail = text.slice(end).startsWith("\n") ? "\n" : "\n\n";
  const at = start + lead.length;
  return {
    from: start,
    to: end,
    insert: lead + block + trail,
    select: [at + focus[0], at + focus[1]],
  };
}

/** Checks or unchecks the checklist item that starts at `offset`; null if there is none. */
export function toggleTask(text: string, offset: number): Edit | null {
  const item = /^(?:[-*+]|\d{1,9}[.)])\s+\[([ x])\]/i.exec(
    text.slice(offset, offset + 40),
  );
  if (!item) return null;
  const at = offset + item[0].length - 2;
  const insert = item[1] === " " ? "x" : " ";
  return { from: at, to: at + 1, insert, select: [at + 2, at + 2] };
}
