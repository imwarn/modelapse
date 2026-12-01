/**
 * [INPUT]: 依赖浏览器全局 Node.prototype（SSR 环境下自动跳过）
 * [OUTPUT]: 导出 installDomMutationGuard、patchNodePrototype 及 DomMismatchRecord/DomMutationGuardOptions 类型，为第三方翻译插件/扩展 DOM 劫持提供幂等容错防线
 * [POS]: apps/web/src/lib 的客户端 DOM 变更纵深防御模块，由 router.tsx 在客户端启动阶段幂等挂载，防止 Chrome 翻译 <font> 包裹或扩展节点改写触发 React removeChild/insertBefore 白屏崩溃
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

export interface DomMismatchRecord {
  readonly operation: "removeChild" | "insertBefore";
  readonly parentName: string;
  readonly targetName: string;
  readonly actualParentName: string | null;
  readonly recoveredViaAncestor: boolean;
}

export interface DomMutationGuardOptions {
  readonly onMismatch?: (record: DomMismatchRecord) => void;
}

export interface MinimalNodeLike {
  readonly nodeName: string;
  readonly parentNode: MinimalNodeLike | null;
}

export interface PatchableNodePrototype<TNode extends MinimalNodeLike = Node> {
  removeChild<T extends TNode>(child: T): T;
  insertBefore<T extends TNode>(newNode: T, referenceNode: TNode | null): T;
}

const GUARD_SYMBOL = Symbol.for("modelapse.domMutationGuardInstalled");

function resolveDirectChildAncestor<TNode extends MinimalNodeLike>(
  container: TNode,
  referenceNode: TNode,
): TNode | null {
  let cursor: MinimalNodeLike | null = referenceNode.parentNode;
  let hops = 0;
  while (cursor && hops < 16) {
    if (cursor.parentNode === container) {
      return cursor as TNode;
    }
    cursor = cursor.parentNode;
    hops += 1;
  }
  return null;
}

function defaultWarn(record: DomMismatchRecord): void {
  if (typeof console !== "undefined" && typeof console.warn === "function") {
    console.warn(
      `[Modelapse DOM Guard] Recovered external DOM mutation during ${record.operation} on <${record.parentName}> (target: ${record.targetName}, actualParent: ${record.actualParentName ?? "null"}, recoveredViaAncestor: ${String(record.recoveredViaAncestor)}).`,
    );
  }
}

/**
 * Patches `removeChild` and `insertBefore` on a Node prototype object idempotently.
 * Extracted for deterministic Node-side unit testing without requiring a full DOM runtime.
 */
export function patchNodePrototype<TNode extends MinimalNodeLike>(
  nodeProto: PatchableNodePrototype<TNode>,
  options?: DomMutationGuardOptions,
): boolean {
  const markedProto = nodeProto as PatchableNodePrototype<TNode> & {
    [GUARD_SYMBOL]?: boolean;
  };
  if (markedProto[GUARD_SYMBOL]) {
    return false;
  }

  const originalRemoveChild = nodeProto.removeChild;
  const originalInsertBefore = nodeProto.insertBefore;
  if (
    typeof originalRemoveChild !== "function" ||
    typeof originalInsertBefore !== "function"
  ) {
    return false;
  }

  const report = options?.onMismatch ?? defaultWarn;

  nodeProto.removeChild = function guardedRemoveChild<T extends TNode>(
    this: TNode,
    child: T,
  ): T {
    if (child && child.parentNode !== this) {
      report({
        operation: "removeChild",
        parentName: this?.nodeName ?? "UNKNOWN",
        targetName: child.nodeName ?? "UNKNOWN",
        actualParentName: child.parentNode?.nodeName ?? null,
        recoveredViaAncestor: false,
      });
      return child;
    }
    return originalRemoveChild.call(this, child) as T;
  };

  nodeProto.insertBefore = function guardedInsertBefore<T extends TNode>(
    this: TNode,
    newNode: T,
    referenceNode: TNode | null,
  ): T {
    if (referenceNode && referenceNode.parentNode !== this) {
      const ancestor = resolveDirectChildAncestor(this, referenceNode);
      report({
        operation: "insertBefore",
        parentName: this?.nodeName ?? "UNKNOWN",
        targetName: referenceNode.nodeName ?? "UNKNOWN",
        actualParentName: referenceNode.parentNode?.nodeName ?? null,
        recoveredViaAncestor: ancestor !== null,
      });
      if (ancestor) {
        return originalInsertBefore.call(this, newNode, ancestor) as T;
      }
      return newNode;
    }
    return originalInsertBefore.call(this, newNode, referenceNode) as T;
  };

  markedProto[GUARD_SYMBOL] = true;
  return true;
}

/**
 * Installs the idempotent DOM mutation guard in browser environments.
 * Safe no-op during SSR or non-browser test execution.
 */
export function installDomMutationGuard(
  options?: DomMutationGuardOptions,
): boolean {
  if (typeof window === "undefined" || typeof Node === "undefined") {
    return false;
  }
  return patchNodePrototype(Node.prototype, options);
}
