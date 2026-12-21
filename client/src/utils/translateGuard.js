// Lets browser translators (Chrome/Edge "Translate this page") work without crashing React.
// Translators move text nodes into <font> wrappers, so when React later removes or inserts
// next to those nodes the browser throws "removeChild/insertBefore: not a child of this node".
// Instead of crashing (or silently dropping content), these guards perform the operation on
// the node's real position. The site's own language selector remains the recommended option.
if (typeof Node === 'function' && Node.prototype) {
  const { removeChild, insertBefore } = Node.prototype;

  Node.prototype.removeChild = function guardedRemoveChild(child) {
    if (child.parentNode !== this) {
      // The node was moved inside a translator wrapper: remove it from where it actually is.
      if (child.parentNode) return removeChild.call(child.parentNode, child);
      return child;
    }
    return removeChild.call(this, child);
  };

  Node.prototype.insertBefore = function guardedInsertBefore(newNode, referenceNode) {
    if (referenceNode && referenceNode.parentNode !== this) {
      // Find the ancestor of the reference node that is still a direct child of this node.
      let anchor = referenceNode;
      while (anchor && anchor.parentNode !== this) anchor = anchor.parentNode;
      return insertBefore.call(this, newNode, anchor || null); // null → append at the end
    }
    return insertBefore.call(this, newNode, referenceNode);
  };
}
