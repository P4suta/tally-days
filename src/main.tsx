/* @refresh reload */
import { render } from 'solid-js/web';
import { App } from './components/App';
import './styles/tokens.css';
import './styles/reset.css';
import './styles/app.css';
import './styles/crt.css';

const root = document.getElementById('root');
if (root === null) {
  throw new Error('Root element #root not found in index.html');
}

render(() => <App />, root);
