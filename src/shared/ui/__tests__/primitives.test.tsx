import { fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from '../Button';
import { Chip } from '../Chip';
import { clampFill } from '../FillBar';
import { RoundButton } from '../RoundButton';
import { Text } from '../Text';
import { lightColors } from '../theme/colors';
import { textVariants } from '../theme/typography';

describe('Button', () => {
  it('calls onPress', async () => {
    const onPress = jest.fn();
    await render(<Button label="Book" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Book' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not fire and reports disabled state when disabled', async () => {
    const onPress = jest.fn();
    await render(<Button label="Book" onPress={onPress} disabled />);
    const button = screen.getByRole('button', { name: 'Book' });
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
    expect(button).toBeDisabled();
  });
});

describe('Chip', () => {
  it('speaks label and count, and exposes selection', async () => {
    await render(<Chip label="Upcoming" count={312} selected onPress={() => {}} />);
    expect(screen.getByRole('button', { name: 'Upcoming, 312' })).toBeSelected();
  });
});

describe('RoundButton', () => {
  it('is a labelled button when pressable', async () => {
    const onPress = jest.fn();
    await render(<RoundButton icon="share" accessibilityLabel="Share event" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Share event' }));
    expect(onPress).toHaveBeenCalled();
  });

  it('is not an extra accessible control when purely decorative', async () => {
    await render(<RoundButton icon="arrowRight" accessibilityLabel="Open" variant="dark" />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('Text', () => {
  it('applies the variant typography, colour token and Dynamic Type cap', async () => {
    await render(
      <Text variant="display" color="serifMuted">
        Paris
      </Text>,
    );
    const text = screen.getByText('Paris');
    expect(text).toHaveStyle({
      fontFamily: textVariants.display.style.fontFamily,
      color: lightColors.text.serifMuted,
    });
    expect(text.props.maxFontSizeMultiplier).toBe(textVariants.display.maxFontSizeMultiplier);
  });
});

describe('clampFill', () => {
  it.each([
    [0.5, 0.5],
    [-1, 0],
    [1.4, 1], // over-booked (e.g. 16/12) renders as a full bar
    [NaN, 0], // 0/0 capacity
    [Infinity, 0],
  ])('clampFill(%p) = %p', (input, expected) => {
    expect(clampFill(input)).toBe(expected);
  });
});
