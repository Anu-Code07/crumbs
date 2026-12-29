import { Component, type ReactNode } from 'react';

type Props = {
  /** What the children were drawn from. When any of it changes, a failed block gets a fresh try. */
  drawnFrom: readonly unknown[];
  children: ReactNode;
  onError(error: Error): void;
};

/** Hides one failing block so the rest of the screen survives. Only a class can catch render errors. */
export class BlockBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    this.props.onError(error);
  }

  componentDidUpdate({ drawnFrom }: Props) {
    const changed = drawnFrom.some((value, index) => value !== this.props.drawnFrom[index]);
    if (this.state.failed && changed) this.setState({ failed: false });
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
