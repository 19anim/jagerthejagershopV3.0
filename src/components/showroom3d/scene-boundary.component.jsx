import { Component } from "react";

// A model that fails to download, or a graphics card that gives up, must not blank the whole site.
class SceneBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export default SceneBoundary;
