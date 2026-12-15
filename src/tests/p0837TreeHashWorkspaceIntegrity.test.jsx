import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  vi,
} from 'vitest';

import {
  render,
  screen,
  fireEvent,
  act,
  cleanup,
} from '@testing-library/react';

import {
  MemoryRouter,
  Routes,
  Route,
} from 'react-router-dom';

import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { AuthProvider } from '../auth/AuthProvider.jsx';
import { TreeStudioProvider } from '../context/TreeStudioContext.jsx';
import { TreeHashWorkspacePage } from '../pages/TreeHashWorkspacePage.jsx';

function mountWorkspace(
  path = '/workspace/trees/binary-tree-preorder'
) {
  return render(
    <ThemeProvider>
      <SettingsProvider>
        <AuthProvider>
          <TreeStudioProvider>
            <MemoryRouter initialEntries={[path]}>
              <Routes>
                <Route
                  path="/workspace/trees/:algorithmId"
                  element={
                    <TreeHashWorkspacePage defaultGroup="trees" />
                  }
                />

                <Route
                  path="/workspace/hashing/:algorithmId"
                  element={
                    <TreeHashWorkspacePage defaultGroup="hashing" />
                  }
                />
              </Routes>
            </MemoryRouter>
          </TreeStudioProvider>
        </AuthProvider>
      </SettingsProvider>
    </ThemeProvider>
  );
}

async function openControls() {
  const expand = screen.queryByRole('button', {
    name: /Expand inspector panel/i,
  });

  if (expand) fireEvent.click(expand);

  const open = screen.queryByLabelText(
    'Open Controls panel'
  );

  if (open) fireEvent.click(open);

  const mobile = screen.queryByRole('button', {
    name: /^Controls$/i,
  });

  if (mobile) fireEvent.click(mobile);

  await act(async () => {
    await vi.dynamicImportSettled();
  });
}

async function openBinaryTree() {
  mountWorkspace();
  await openControls();

  await screen.findByLabelText('Node value');
}

function emptyTree() {
  fireEvent.click(
    screen.getByRole('button', {
      name: /^empty$/i,
    })
  );
}

function setNodeValue(value) {
  fireEvent.change(
    screen.getByLabelText('Node value'),
    { target: { value } }
  );
}

function addRoot() {
  fireEvent.click(
    screen.getByRole('button', {
      name: '+ Root',
    })
  );
}

describe('Batch 4 - Tree workspace integrity', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(async () => {
    cleanup();

    await act(async () => {
      await vi.dynamicImportSettled();
    });
  });

  it.each([
    '',
    '1.5',
    '9007199254740992',
    '-9007199254740992',
    '1e20',
  ])('rejects invalid root input %j', async value => {
    await openBinaryTree();
    emptyTree();

    setNodeValue(value);
    addRoot();

    expect(
      screen.getByText(
        'Enter a valid integer value first.'
      )
    ).toBeInTheDocument();

    // A valid subsequent root must still succeed.
    setNodeValue('10');
    addRoot();

    expect(
      screen.queryByText(
        'Root already exists. Reset or select a node to add children.'
      )
    ).not.toBeInTheDocument();

    expect(
      screen.getByText(
        'Updated binary tree structure.'
      )
    ).toBeInTheDocument();
  });

  it.each([
    '0',
    '-42',
    '42',
  ])('accepts explicitly entered integer root %s', async value => {
    await openBinaryTree();
    emptyTree();

    setNodeValue(value);
    addRoot();

    expect(
      screen.getByText(
        'Updated binary tree structure.'
      )
    ).toBeInTheDocument();

    addRoot();

    expect(
      screen.getByText(
        'Root already exists. Reset or select a node to add children.'
      )
    ).toBeInTheDocument();
  });

  it.each([
    '+ Left Child',
    '+ Right Child',
    'Edit Selected',
    'Remove',
  ])('rejects %s without a selected node', async action => {
    await openBinaryTree();

    setNodeValue('42');

    fireEvent.click(
      screen.getByRole('button', {
        name: action,
      })
    );

    expect(
      screen.getByText(
        'Click a node in the canvas to select it first.'
      )
    ).toBeInTheDocument();

    expect(
      screen.queryByText(
        'Updated binary tree structure.'
      )
    ).not.toBeInTheDocument();
  });

  it('recovers from invalid root input after loading a preset', async () => {
    await openBinaryTree();
    emptyTree();

    setNodeValue('');
    addRoot();

    expect(
      screen.getByText(
        'Enter a valid integer value first.'
      )
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', {
        name: /^single$/i,
      })
    );

    expect(
      screen.queryByText(
        'Enter a valid integer value first.'
      )
    ).not.toBeInTheDocument();

    setNodeValue('42');
    addRoot();

    expect(
      screen.getByText(
        'Root already exists. Reset or select a node to add children.'
      )
    ).toBeInTheDocument();
  });

  it('replaces a custom tree using the empty preset', async () => {
    await openBinaryTree();

    fireEvent.change(
      screen.getByLabelText('Level-order tree input'),
      {
        target: { value: '10' },
      }
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Build Tree',
      })
    );

    expect(
      screen.getByText('Custom tree ready.')
    ).toBeInTheDocument();

    emptyTree();

    setNodeValue('20');
    addRoot();

    expect(
      screen.getByText(
        'Updated binary tree structure.'
      )
    ).toBeInTheDocument();
  });

  it('supports recovery after a rejected second root', async () => {
    await openBinaryTree();

    setNodeValue('10');
    addRoot();

    expect(
      screen.getByText(
        'Root already exists. Reset or select a node to add children.'
      )
    ).toBeInTheDocument();

    emptyTree();
    addRoot();

    expect(
      screen.queryByText(
        'Root already exists. Reset or select a node to add children.'
      )
    ).not.toBeInTheDocument();

    expect(
      screen.getByText(
        'Updated binary tree structure.'
      )
    ).toBeInTheDocument();
  });
});