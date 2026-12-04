package org.algolens.contracts;

/**
 * Runtime exception thrown when inputs violate AlgoLens API contracts or domains.
 */
public class AlgoLensException extends IllegalArgumentException {
    private final String code;

    public AlgoLensException(String message, String code) {
        super(message);
        this.code = code;
    }

    public String getCode() {
        return code;
    }
}
