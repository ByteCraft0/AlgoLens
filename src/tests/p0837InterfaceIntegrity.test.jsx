import {
  describe,
  it,
  expect,
  vi,
} from 'vitest';

import {
  render,
  screen,
  fireEvent,
  within,
} from '@testing-library/react';

import {
  LanguageCapabilitySelect,
} from '../components/codestudio/LanguageCapabilitySelect.jsx';

import {
  SearchingInputConfigPanel,
} from '../components/workspace/SearchingInputConfigPanel.jsx';

function languageButton() {
  return screen.getByRole('combobox', {
    name: 'Execution Language Mode',
  });
}

function activeOption() {
  const id = languageButton().getAttribute(
    'aria-activedescendant'
  );

  return id ? document.getElementById(id) : null;
}

function key(name) {
  fireEvent.keyDown(languageButton(), {
    key: name,
  });
}

describe('Batch 4 - Language selector integrity', () => {
  it('does not reference a hidden listbox', () => {
    render(
      <LanguageCapabilitySelect value="javascript" />
    );

    expect(languageButton()).toHaveAttribute(
      'aria-expanded',
      'false'
    );

    expect(languageButton()).not.toHaveAttribute(
      'aria-activedescendant'
    );

    expect(languageButton()).not.toHaveAttribute(
      'aria-controls'
    );
  });

  it.each([
    'ArrowDown',
    'ArrowUp',
    'Enter',
    ' ',
  ])('opens with keyboard key %s', name => {
    render(
      <LanguageCapabilitySelect value="javascript" />
    );

    key(name);

    expect(screen.getByRole('listbox'))
      .toBeInTheDocument();

    expect(activeOption()).not.toBeNull();

    expect(activeOption()).toHaveAttribute(
      'aria-selected',
      'true'
    );
  });

  it('supports Home and End navigation', () => {
    render(
      <LanguageCapabilitySelect value="javascript" />
    );

    key('Enter');

    const options = screen.getAllByRole('option');

    key('End');
    expect(activeOption()).toBe(
      options[options.length - 1]
    );

    key('Home');
    expect(activeOption()).toBe(options[0]);
  });

  it('wraps forward at the final option', () => {
    render(
      <LanguageCapabilitySelect value="javascript" />
    );

    key('Enter');
    key('End');
    key('ArrowDown');

    expect(activeOption()).toBe(
      screen.getAllByRole('option')[0]
    );
  });

  it('wraps backward at the first option', () => {
    render(
      <LanguageCapabilitySelect value="javascript" />
    );

    key('Enter');

    const options = screen.getAllByRole('option');

    key('Home');
    key('ArrowUp');

    expect(activeOption()).toBe(
      options[options.length - 1]
    );
  });

  it('selects the highlighted language with Enter', () => {
    const change = vi.fn();

    render(
      <LanguageCapabilitySelect
        value="javascript"
        onChange={change}
      />
    );

    key('Enter');
    key('ArrowDown');

    const expected = activeOption().id;

    key('Enter');

    expect(change).toHaveBeenCalledTimes(1);

    expect(expected.endsWith(
      `-${change.mock.calls[0][0]}`
    )).toBe(true);

    expect(screen.queryByRole('listbox'))
      .toBeNull();

    expect(languageButton()).toHaveFocus();
  });

  it('closes on Tab without selecting a language', () => {
    const change = vi.fn();

    render(
      <LanguageCapabilitySelect
        value="javascript"
        onChange={change}
      />
    );

    key('Enter');
    key('ArrowDown');
    key('Tab');

    expect(screen.queryByRole('listbox'))
      .toBeNull();

    expect(change).not.toHaveBeenCalled();
  });

  it('restores the selected option after abandoning navigation', () => {
    render(
      <LanguageCapabilitySelect value="javascript" />
    );

    key('Enter');

    const initial = activeOption().id;

    key('ArrowDown');
    key('Escape');

    expect(screen.queryByRole('listbox'))
      .toBeNull();

    key('Enter');

    expect(activeOption().id).toBe(initial);
  });

  it('closes when clicking outside', () => {
    render(
      <div>
        <LanguageCapabilitySelect value="javascript" />
        <button type="button">Outside</button>
      </div>
    );

    key('Enter');

    fireEvent.mouseDown(
      screen.getByRole('button', {
        name: 'Outside',
      })
    );

    expect(screen.queryByRole('listbox'))
      .toBeNull();
  });

  it('closes on focus leaving the selector', () => {
    render(
      <div>
        <LanguageCapabilitySelect value="javascript" />
        <button type="button">Outside</button>
      </div>
    );

    key('Enter');

    fireEvent.blur(languageButton(), {
      relatedTarget: screen.getByRole('button', {
        name: 'Outside',
      }),
    });

    expect(screen.queryByRole('listbox'))
      .toBeNull();
  });

  it('supports mouse selection', () => {
    const change = vi.fn();

    render(
      <LanguageCapabilitySelect
        value="javascript"
        onChange={change}
      />
    );

    fireEvent.click(languageButton());

    const option = screen.getAllByRole('option')[0];

    fireEvent.mouseEnter(option);

    expect(activeOption()).toBe(option);

    fireEvent.click(option);

    expect(change).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('listbox'))
      .toBeNull();
  });

  it('preserves keyboard navigation during runtime updates', () => {
    const view = render(
      <LanguageCapabilitySelect
        value="javascript"
        pythonStatus="idle"
      />
    );

    key('Enter');
    key('ArrowDown');

    const previous = activeOption().id;

    view.rerender(
      <LanguageCapabilitySelect
        value="javascript"
        pythonStatus="loading"
      />
    );

    expect(activeOption().id).toBe(previous);
  });

  it('uses a valid fallback for unknown language identifiers', () => {
    render(
      <LanguageCapabilitySelect
        value="unknown-language"
      />
    );

    key('Enter');

    expect(activeOption()).toHaveAttribute(
      'aria-selected',
      'true'
    );
  });
});

function searching(props = {}) {
  return (
    <SearchingInputConfigPanel
      currentInput={{
        array: [1, 2, 3],
        target: 2,
      }}
      onApplyInput={vi.fn(() => ({
        success: true,
      }))}
      inputConstraints={{
        maxSize: 50,
      }}
      {...props}
    />
  );
}

function apply() {
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Apply Input',
    })
  );
}

function arrayInput(value) {
  fireEvent.change(
    screen.getByLabelText('Search input array'),
    { target: { value } }
  );
}

function targetInput(value) {
  fireEvent.change(
    screen.getByLabelText('Search target value'),
    { target: { value } }
  );
}

function generate() {
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Generate Valid Input',
    })
  );
}

describe('Batch 4 - Searching input integrity', () => {
  it.each([
    '',
    ' ',
    'Infinity',
    'NaN',
    '2.5',
    '0x10',
    '1e3',
    '9007199254740993',
  ])('rejects invalid target %j', value => {
    const applied = vi.fn();

    render(searching({
      onApplyInput: applied,
    }));

    targetInput(value);
    apply();

    expect(applied).not.toHaveBeenCalled();

    expect(screen.getByRole('alert'))
      .toHaveTextContent('Target must be');
  });

  it.each([
    '1,,2',
    '1, ,2',
    '1,2,',
    ',1,2',
    '1,Infinity',
    '1,2.5',
    '1,0x10',
    '1,9007199254740993',
  ])('rejects malformed array %s', value => {
    const applied = vi.fn();

    render(searching({
      onApplyInput: applied,
    }));

    arrayInput(value);
    apply();

    expect(applied).not.toHaveBeenCalled();

    expect(screen.getByRole('alert'))
      .toBeInTheDocument();
  });

  it('preserves valid signed integers', () => {
    const applied = vi.fn();

    render(searching({
      onApplyInput: applied,
    }));

    arrayInput('-3, +2, 5');
    targetInput('-3');
    apply();

    expect(applied).toHaveBeenCalledWith(
      expect.objectContaining({
        array: [-3, 2, 5],
        target: -3,
      })
    );
  });

  it('does not silently sort invalid ordering', () => {
    const applied = vi.fn();

    render(searching({
      currentInput: {
        array: [3, 1, 2],
        target: 2,
      },
      inputConstraints: {
        requiresSorted: true,
        maxSize: 50,
      },
      onApplyInput: applied,
    }));

    apply();

    expect(applied).not.toHaveBeenCalled();

    const sort = screen.getByTestId(
      'explicit-sort-ascending-btn'
    );

    fireEvent.click(sort);

    expect(applied).toHaveBeenCalledWith(
      expect.objectContaining({
        array: [1, 2, 3],
        target: 2,
      })
    );
  });

  it('generates a genuinely empty array for size zero', () => {
    const applied = vi.fn();

    render(searching({
      onApplyInput: applied,
    }));

    fireEvent.change(
      screen.getByLabelText('Size:'),
      { target: { value: '0' } }
    );

    generate();

    expect(
      screen.getByLabelText('Search input array')
    ).toHaveValue('');

    expect(applied).toHaveBeenCalledWith(
      expect.objectContaining({
        array: [],
      })
    );
  });

  it('rejects fractional generated array sizes', () => {
    const applied = vi.fn();

    render(searching({
      onApplyInput: applied,
    }));

    fireEvent.change(
      screen.getByLabelText('Size:'),
      { target: { value: '2.5' } }
    );

    generate();

    expect(applied).not.toHaveBeenCalled();

    expect(screen.getByRole('alert'))
      .toHaveTextContent('Array size');
  });

  it('rejects generated sizes beyond the constraint', () => {
    const applied = vi.fn();

    render(searching({
      onApplyInput: applied,
      inputConstraints: {
        maxSize: 5,
      },
    }));

    fireEvent.change(
      screen.getByLabelText('Size:'),
      { target: { value: '6' } }
    );

    generate();

    expect(applied).not.toHaveBeenCalled();

    expect(screen.getByRole('alert'))
      .toHaveTextContent('Array size');
  });

  it('generates deterministic arrays for the same seed', () => {
    const applied = vi.fn();

    render(searching({
      onApplyInput: applied,
    }));

    generate();
    generate();

    expect(applied).toHaveBeenCalledTimes(2);

    expect(applied.mock.calls[0][0])
      .toEqual(applied.mock.calls[1][0]);
  });

  it('blocks programmatic form submissions while disabled', () => {
    const applied = vi.fn();

    render(searching({
      disabled: true,
      onApplyInput: applied,
    }));

    const panel = screen.getByTestId(
      'searching-input-config'
    );

    const form = panel.querySelector('form');

    fireEvent.submit(form);

    expect(applied).not.toHaveBeenCalled();

    expect(
      within(panel).getByRole('button', {
        name: 'Generate Valid Input',
      })
    ).toBeDisabled();
  });

  it('reports synchronous application failures', () => {
    render(searching({
      onApplyInput: () => {
        throw new Error('Application failed');
      },
    }));

    apply();

    expect(screen.getByRole('alert'))
      .toHaveTextContent('Failed to apply input');
  });

  it('reports explicit application rejection', () => {
    render(searching({
      onApplyInput: () => ({
        success: false,
        error: 'Rejected input',
      }),
    }));

    apply();

    expect(screen.getByRole('alert'))
      .toHaveTextContent('Rejected input');
  });

  it('rejects empty matrix cells', () => {
    const applied = vi.fn();

    render(searching({
      currentInput: {
        matrix: [[1, 2], [3, 4]],
        target: 2,
      },
      inputConstraints: {
        requiresMatrix: true,
        maxRows: 5,
        maxCols: 5,
      },
      onApplyInput: applied,
    }));

    fireEvent.change(
      screen.getByLabelText(
        'Sorted 2D matrix input'
      ),
      {
        target: {
          value: '1,,3\n4,5,6',
        },
      }
    );

    apply();

    expect(applied).not.toHaveBeenCalled();
    expect(screen.getByRole('alert'))
      .toBeInTheDocument();
  });

  it('rejects fractional matrix dimensions', () => {
    const applied = vi.fn();

    render(searching({
      currentInput: {
        matrix: [[1]],
        target: 1,
      },
      inputConstraints: {
        requiresMatrix: true,
        maxRows: 10,
        maxCols: 10,
      },
      onApplyInput: applied,
    }));

    fireEvent.change(
      screen.getByLabelText('Rows:'),
      { target: { value: '2.5' } }
    );

    generate();

    expect(applied).not.toHaveBeenCalled();

    expect(screen.getByRole('alert'))
      .toHaveTextContent('Matrix dimensions');
  });

  it('respects matrix dimension constraints', () => {
    const applied = vi.fn();

    render(searching({
      currentInput: {
        matrix: [[1]],
        target: 1,
      },
      inputConstraints: {
        requiresMatrix: true,
        maxRows: 2,
        maxCols: 2,
      },
      onApplyInput: applied,
    }));

    fireEvent.change(
      screen.getByLabelText('Rows:'),
      { target: { value: '3' } }
    );

    generate();

    expect(applied).not.toHaveBeenCalled();

    expect(screen.getByRole('alert'))
      .toHaveTextContent('Matrix dimensions');
  });
});