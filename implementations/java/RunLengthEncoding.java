import java.util.*;

public class RunLengthEncoding {
    public record Run(char ch, int count) {}

    public static List<Run> runLengthEncoding(String text) {
        if (text == null) throw new IllegalArgumentException("Missing input");
        for (int i = 0; i < text.length(); ++i) {
            char ch = text.charAt(i);
            if (ch < 32 || ch > 126) throw new IllegalArgumentException("Use printable ASCII characters");
        }
        List<Run> runs = new ArrayList<>();
        int n = text.length();
        int i = 0;
        while (i < n) {
            char ch = text.charAt(i);
            int runLen = 1;
            while (i + runLen < n && text.charAt(i + runLen) == ch) {
                ++runLen;
            }
            runs.add(new Run(ch, runLen));
            i += runLen;
        }
        return runs;
    }
}
