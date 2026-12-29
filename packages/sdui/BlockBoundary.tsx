import { Component, type ReactNode } from 'react';
import type { BaseBlock } from './parser';

type Props = {
  block: BaseBlock;
  children: ReactNode;
  onError?: ((blockId: string, error: Error) => void) | undefined;
};

/** Hides one failing block so the rest of the screen survives. Only a class can catch render errors. */
export class BlockBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    this.props.onError?.(this.props.block.id, error);
  }

  componentDidUpdate(previous: Props) {
    // Every parse makes new block objects, so a new layout gets a fresh try.
    if (this.state.failed && previous.block !== this.props.block) this.setState({ failed: false });
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
