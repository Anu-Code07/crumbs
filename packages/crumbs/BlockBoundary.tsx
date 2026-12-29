import { Component, type ReactNode } from 'react';

type Props = {
  /** What the children were drawn from. When any of it changes, a failed block gets a fresh try. */
  drawnFrom: readonly unknown[];
  children: ReactNode;
  onError(error: Error): void;
  /** Shown instead of a failed block. Nothing when left out. */
  renderError?: ((error: Error) => ReactNode) | undefined;
};

/** Hides one failing block so the rest of the screen survives. Only a class can catch render errors. */
export class BlockBoundary extends Component<Props, { error: Error | null }> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    this.props.onError(error);
  }

  componentDidUpdate({ drawnFrom }: Props) {
    const changed = drawnFrom.some((value, index) => value !== this.props.drawnFrom[index]);
    if (this.state.error && changed) this.setState({ error: null });
  }

  render() {
    const { error } = this.state;
    return error ? (this.props.renderError?.(error) ?? null) : this.props.children;
  }
}
