export const LIBRARY_PROGRAMS = [
  {
    name: 'String and StringBuilder operations',
    source: `
public class Main {
  public static void main(String[] args) {
    String s = "  AlgoLens Java 17  ";
    String trimmed = s.trim();
    System.out.println(trimmed.length() + ":" + trimmed.toUpperCase() + ":" + trimmed.substring(0, 8));
    System.out.println(trimmed.indexOf("Java") + ":" + trimmed.contains("17") + ":" + trimmed.replace("17", "Subset"));
    StringBuilder sb = new StringBuilder("abc");
    sb.append("def").insert(3, "-").reverse();
    System.out.println(sb.toString() + ":" + sb.length());
  }
}`,
  },
  {
    name: 'Scanner tokens and lines',
    stdin: '42 9223372036854775807 3.5\nhello world\n',
    source: `
import java.util.Scanner;
public class Main {
  public static void main(String[] args) {
    Scanner sc = new Scanner(System.in);
    int a = sc.nextInt();
    long b = sc.nextLong();
    double c = sc.nextDouble();
    sc.nextLine();
    String line = sc.nextLine();
    System.out.println(a + "|" + b + "|" + c + "|" + line);
  }
}`,
  },
  {
    name: 'Math and Wrapper classes',
    source: `
public class Main {
  public static void main(String[] args) {
    System.out.println(Math.max(10, 25) + " " + Math.min(-4, -9) + " " + Math.abs(-42));
    System.out.println((int) Math.pow(2, 10) + " " + (int) Math.sqrt(144));
    Integer x = Integer.valueOf("123");
    Long y = Long.parseLong("9000000000");
    System.out.println(x + " " + y + " " + Integer.MAX_VALUE + " " + Integer.MIN_VALUE);
    System.out.println(Character.isDigit('7') + " " + Character.toLowerCase('Z'));
  }
}`,
  },
  {
    name: 'ArrayList, LinkedList, Stack, and ArrayDeque',
    source: `
import java.util.*;
public class Main {
  public static void main(String[] args) {
    ArrayList<Integer> list = new ArrayList<>();
    list.add(3); list.add(1); list.add(2);
    Collections.sort(list);
    System.out.println(list + " size=" + list.size() + " get1=" + list.get(1));

    LinkedList<String> ll = new LinkedList<>();
    ll.add("b"); ll.addFirst("a"); ll.addLast("c");
    System.out.println(ll.removeFirst() + "-" + ll.removeLast() + "-" + ll.size());

    Stack<Integer> st = new Stack<>();
    st.push(10); st.push(20);
    System.out.println(st.peek() + " " + st.pop() + " " + st.isEmpty());

    ArrayDeque<Integer> dq = new ArrayDeque<>();
    dq.offer(1); dq.offer(2);
    System.out.println(dq.poll() + " " + dq.peek());
  }
}`,
  },
  {
    name: 'HashMap, HashSet, TreeMap, TreeSet, and PriorityQueue',
    source: `
import java.util.*;
public class Main {
  public static void main(String[] args) {
    HashMap<String, Integer> map = new HashMap<>();
    map.put("a", 1); map.put("b", 2);
    System.out.println(map.get("a") + " " + map.containsKey("b") + " " + map.getOrDefault("c", 99));

    HashSet<Integer> set = new HashSet<>();
    set.add(5); set.add(5); set.add(8);
    System.out.println(set.size() + " " + set.contains(8));

    TreeSet<Integer> ts = new TreeSet<>();
    ts.add(30); ts.add(10); ts.add(20);
    System.out.println(ts.first() + " " + ts.last() + " " + ts);

    TreeMap<String, Integer> tm = new TreeMap<>();
    tm.put("z", 1); tm.put("a", 2);
    System.out.println(tm.firstKey() + " " + tm.lastKey());

    PriorityQueue<Integer> pq = new PriorityQueue<>();
    pq.offer(30); pq.offer(10); pq.offer(20);
    System.out.println(pq.poll() + " " + pq.poll() + " " + pq.poll());
  }
}`,
  },
  {
    name: 'Arrays and Collections utilities',
    source: `
import java.util.*;
public class Main {
  public static void main(String[] args) {
    int[] arr = {9, 3, 7, 1, 5};
    Arrays.sort(arr);
    System.out.println(Arrays.toString(arr));
    System.out.println(Arrays.binarySearch(arr, 7));
    int[] filled = new int[4];
    Arrays.fill(filled, 7);
    System.out.println(Arrays.toString(filled));
    ArrayList<Integer> nums = new ArrayList<>(Arrays.asList(4, 1, 3, 2));
    Collections.reverse(nums);
    System.out.println(nums);
  }
}`,
  },
  {
    name: 'printf formatting',
    source: `
public class Main {
  public static void main(String[] args) {
    System.out.printf("%05d | %.2f | %-6s | %X%n", 42, 3.14159, "hi", 255);
  }
}`,
  },
];
