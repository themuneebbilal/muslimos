import React from 'react';
import { logError } from '../utils/logger';
import { Button, Card, EmptyState } from './ui';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, nonce: 0 };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    logError(this.props.context || 'ui', error, info);
  }

  handleRetry = () => {
    this.setState((current) => ({
      hasError: false,
      error: null,
      nonce: current.nonce + 1,
    }));
  };

  render() {
    if (this.state.hasError) {
      return (
        <Card padding="lg" className="ui-page" style={{ marginTop: 32 }}>
          <EmptyState
            title="Something went wrong on this screen"
            body="Your data is safe. Try again, or go back and reopen the screen."
            action={<Button variant="primary" onClick={this.handleRetry}>Try again</Button>}
          />
        </Card>
      );
    }

    return <React.Fragment key={this.state.nonce}>{this.props.children}</React.Fragment>;
  }
}
