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
  FileExplorerSidebar,
} from '../components/codestudio/FileExplorerSidebar.jsx';

const readers = [];

class ControlledFileReader {
  constructor() {
    this.readyState = 0;
    this.result = null;
    this.onload = null;
    this.onerror = null;
    this.onabort = null;

    this.readAsText = vi.fn(() => {
      this.readyState = 1;
    });

    this.abort = vi.fn(() => {
      this.readyState = 2;
      this.onabort?.();
    });

    readers.push(this);
  }

  complete(result) {
    this.result = result;
    this.readyState = 2;
    this.onload?.();
  }

  fail() {
    this.readyState = 2;
    this.onerror?.();
  }
}

function project(id = 'project-a') {
  return {
    id,
    name: id,
    activeFileId: 'main',
    entryFileId: 'main',
    openFileIds: ['main'],
    files: [{
      id: 'main',
      name: 'main.js',
      language: 'js-subset',
      content: 'console.log(42);',
    }],
  };
}

function setup(overrides = {}) {
  const first = project();
  const second = project('project-b');

  const props = {
    projects: [first, second],
    activeProject: first,
    activeFileId: 'main',
    dirtyFileIds: new Set(),
    entryFileId: 'main',
    practiceChallenges: [],
    onSelectProject: vi.fn(),
    onCreateProject: vi.fn(),
    onRenameProject: vi.fn(),
    onDeleteProject: vi.fn(),
    onExportProject: vi.fn(),
    onImportProjectJson: vi.fn(),
    onImportError: vi.fn(),
    onSelectFile: vi.fn(),
    onCreateFile: vi.fn(),
    onRenameFile: vi.fn(() => true),
    onDuplicateFile: vi.fn(),
    onDeleteFile: vi.fn(),
    onDownloadFile: vi.fn(),
    onImportCurriculum: vi.fn(
      async () => ({ ok: true })
    ),
    onSelectExample: vi.fn(),
    onLoadPracticeChallenges: vi.fn(),
    onImportPracticeChallenge: vi.fn(),
    onPendingRenameChange: vi.fn(),
    onSetEntrypoint: vi.fn(),
    onOpenTemplates: vi.fn(),
    ...overrides,
  };

  const view = render(
    <FileExplorerSidebar {...props} />
  );

  return { props, view, second };
}

function upload(
  file = new File(
    ['{"project":"sample"}'],
    'sample.json',
    { type: 'application/json' }
  )
) {
  const input = document.querySelector(
    'input[type="file"]'
  );

  expect(input).not.toBeNull();

  fireEvent.change(input, {
    target: { files: [file] },
  });
}

function changeProject(context) {
  context.view.rerender(
    <FileExplorerSidebar
      {...context.props}
      activeProject={context.second}
    />
  );
}

beforeEach(() => {
  readers.length = 0;

  vi.stubGlobal(
    'FileReader',
    ControlledFileReader
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Batch 16.4.3D3B - FileReader ownership', () => {
  it('imports a successfully read project file exactly once', () => {
    const { props } = setup();

    upload();

    expect(readers).toHaveLength(1);

    expect(readers[0].readAsText)
      .toHaveBeenCalledTimes(1);

    act(() => {
      readers[0].complete('{"valid":true}');
    });

    expect(props.onImportProjectJson)
      .toHaveBeenCalledExactlyOnceWith(
        '{"valid":true}'
      );
  });

  it('rejects oversized uploads before constructing FileReader', () => {
    const { props } = setup();

    upload({
      name: 'oversized.json',
      size: 16 * 1024 * 1024 + 1,
    });

    expect(readers).toHaveLength(0);

    expect(props.onImportProjectJson)
      .not.toHaveBeenCalled();

    expect(screen.getByRole('alert'))
      .toHaveTextContent(/16 MiB upload limit/i);
  });

  it('accepts a file exactly at the upload size limit', () => {
    setup();

    upload({
      name: 'boundary.json',
      size: 16 * 1024 * 1024,
    });

    expect(readers).toHaveLength(1);

    expect(readers[0].readAsText)
      .toHaveBeenCalledTimes(1);
  });

  it('aborts an earlier reader when a replacement upload begins', () => {
    const { props } = setup();

    upload();

    const first = readers[0];
    const obsoleteCallback = first.onload;

    upload();

    expect(first.abort)
      .toHaveBeenCalledTimes(1);

    expect(readers).toHaveLength(2);

    act(() => {
      first.result = 'obsolete data';

      obsoleteCallback();

      readers[1].complete('current data');
    });

    expect(props.onImportProjectJson)
      .toHaveBeenCalledExactlyOnceWith(
        'current data'
      );
  });

  it('does not allow a completed reader to import twice', () => {
    const { props } = setup();

    upload();

    const reader = readers[0];

    const callback = reader.onload;

    act(() => {
      reader.complete('valid data');
      callback();
    });

    expect(props.onImportProjectJson)
      .toHaveBeenCalledTimes(1);
  });

  it('invalidates a pending reader after project switching', () => {
    const context = setup();

    upload();

    const reader = readers[0];

    const callback = reader.onload;

    changeProject(context);

    expect(reader.abort)
      .toHaveBeenCalledTimes(1);

    act(() => {
      reader.result = 'obsolete project data';

      callback();
    });

    expect(context.props.onImportProjectJson)
      .not.toHaveBeenCalled();
  });

  it('invalidates pending file reads after unmount', () => {
    const { props, view } = setup();

    upload();

    const reader = readers[0];
    const callback = reader.onload;

    view.unmount();

    expect(reader.abort)
      .toHaveBeenCalledTimes(1);

    act(() => {
      reader.result = 'obsolete unmounted data';
      callback();
    });

    expect(props.onImportProjectJson)
      .not.toHaveBeenCalled();
  });

  it('reports active file reading errors', () => {
    const { props } = setup();

    upload();

    act(() => {
      readers[0].fail();
    });

    expect(screen.getByRole('alert'))
      .toHaveTextContent(
        /unable to read the selected project file/i
      );

    expect(props.onImportError)
      .toHaveBeenCalledTimes(1);

    expect(props.onImportProjectJson)
      .not.toHaveBeenCalled();
  });

  it('reports active file reading cancellation', () => {
    const { props } = setup();

    upload();

    act(() => {
      readers[0].abort();
    });

    expect(screen.getByRole('alert'))
      .toHaveTextContent(/reading was cancelled/i);

    expect(props.onImportProjectJson)
      .not.toHaveBeenCalled();
  });

  it('ignores errors from superseded file readers', () => {
    const { props } = setup();

    upload();

    const oldError = readers[0].onerror;

    upload();

    act(() => {
      oldError();
    });

    expect(screen.queryByRole('alert'))
      .not.toBeInTheDocument();

    expect(props.onImportError)
      .not.toHaveBeenCalled();
  });

  it('reports non-text file reading results', () => {
    const { props } = setup();

    upload();

    act(() => {
      readers[0].complete(new ArrayBuffer(8));
    });

    expect(screen.getByRole('alert'))
      .toHaveTextContent(/could not be read as text/i);

    expect(props.onImportProjectJson)
      .not.toHaveBeenCalled();
  });

  it('reports FileReader construction failures', () => {
    vi.stubGlobal(
      'FileReader',
      class {
        constructor() {
          throw new Error('Reader unavailable');
        }
      }
    );

    setup();

    upload();

    expect(screen.getByRole('alert'))
      .toHaveTextContent(/file reading is unavailable/i);
  });

  it('reports synchronous readAsText failures', () => {
    vi.stubGlobal(
      'FileReader',
      class extends ControlledFileReader {
        constructor() {
          super();

          this.readAsText = () => {
            throw new Error('Unable to initiate read');
          };
        }
      }
    );

    const { props } = setup();

    upload();

    expect(screen.getByRole('alert'))
      .toHaveTextContent('Unable to initiate read');

    expect(props.onImportProjectJson)
      .not.toHaveBeenCalled();
  });

  it('reports errors thrown by the project import callback', () => {
    setup({
      onImportProjectJson: vi.fn(() => {
        throw new Error('Invalid project bundle');
      }),
    });

    upload();

    act(() => {
      readers[0].complete('invalid bundle');
    });

    expect(screen.getByRole('alert'))
      .toHaveTextContent('Invalid project bundle');
  });
});

describe('Batch 16.4.3D3B - Explorer state isolation', () => {
  it('resets file rename state after project switching', () => {
    const context = setup();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Rename main.js',
      })
    );

    expect(screen.getByLabelText('Rename File Input'))
      .toBeInTheDocument();

    changeProject(context);

    expect(screen.queryByLabelText('Rename File Input'))
      .not.toBeInTheDocument();

    expect(context.props.onPendingRenameChange)
      .toHaveBeenLastCalledWith(false);
  });

  it('resets project rename state after project switching', () => {
    const context = setup();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Rename Project',
      })
    );

    expect(screen.getByLabelText('Project Name Input'))
      .toBeInTheDocument();

    changeProject(context);

    expect(screen.queryByLabelText('Project Name Input'))
      .not.toBeInTheDocument();
  });

  it('resets incomplete file creation after switching projects', () => {
    const context = setup();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'New File',
      })
    );

    fireEvent.change(
      screen.getByLabelText('New File Name'),
      { target: { value: 'obsolete.js' } }
    );

    changeProject(context);

    expect(screen.queryByLabelText('New File Name'))
      .not.toBeInTheDocument();

    expect(context.props.onCreateFile)
      .not.toHaveBeenCalled();
  });

  it('invalidates obsolete curriculum loading state', async () => {
    let resolve;

    const promise = new Promise(res => {
      resolve = res;
    });

    const context = setup({
      onImportCurriculum: vi.fn(() => promise),
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: '184 Algos',
      })
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Import Personal Copy',
      })
    );

    expect(screen.getByRole('button', {
      name: 'Importing...',
    })).toBeDisabled();

    changeProject(context);

    expect(screen.getByRole('button', {
      name: 'Import Personal Copy',
    })).toBeEnabled();

    await act(async () => {
      resolve({
        ok: false,
        error: 'OBSOLETE_IMPORT_FAILURE',
      });

      await promise;
    });

    expect(screen.queryByRole('alert'))
      .not.toBeInTheDocument();
  });
});